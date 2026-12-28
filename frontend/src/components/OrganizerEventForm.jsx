import { useEffect, useRef, useState } from 'react';
import SmartImage from './SmartImage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ApiError,
  createOrganizerEvent,
  updateOrganizerEvent,
  uploadEventImage,
} from '../lib/api.js';
import {
  EVENT_CATEGORY_OPTIONS,
  EVENT_STATUS_OPTIONS,
  buildEventPayload,
  emptyEventValues,
  eventToFormValues,
  validateEventForm,
  validateImageFile,
} from '../lib/eventForm.js';

// Shared form for the create and edit event pages.
// The image upload runs only after the event exists in the database.
export default function OrganizerEventForm({ mode, event = null, onNotice, onSessionExpired }) {
  const { token } = useAuth();
  const isEdit = mode === 'edit' && Boolean(event);

  const [values, setValues] = useState(() =>
    isEdit ? eventToFormValues(event) : emptyEventValues()
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedMime, setSelectedMime] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [imageError, setImageError] = useState('');
  const [imageInputKey, setImageInputKey] = useState(0);
  const previewRef = useRef('');
  const selectionId = useRef(0);

  // After the event is saved, a failed image upload can be retried here.
  const [recovery, setRecovery] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    []
  );

  function clearPreview() {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = '';
    }
    setPreviewUrl('');
  }

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleImageChange(file) {
    const id = selectionId.current + 1;
    selectionId.current = id;
    setImageError('');

    if (!file) {
      setSelectedFile(null);
      setSelectedMime('');
      clearPreview();
      return;
    }

    const result = await validateImageFile(file);
    if (id !== selectionId.current) return;

    if (!result.ok) {
      setSelectedFile(null);
      setSelectedMime('');
      clearPreview();
      setImageError(result.error);
      return;
    }

    clearPreview();
    previewRef.current = URL.createObjectURL(file);
    setPreviewUrl(previewRef.current);
    setSelectedFile(file);
    setSelectedMime(result.mime);
  }

  function clearImage() {
    selectionId.current += 1;
    setSelectedFile(null);
    setSelectedMime('');
    setImageError('');
    clearPreview();
    setImageInputKey((key) => key + 1);
  }

  function validateBeforeSubmit() {
    const nextErrors = validateEventForm(values);
    setErrors(nextErrors);
    setFormError('');

    if (imageError) {
      setFormError('Choose a valid cover image or clear the selected image.');
      return false;
    }

    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    if (busy || recovery) return;
    if (!validateBeforeSubmit()) return;

    const payload = buildEventPayload(values);
    setBusy(true);

    try {
      let savedEvent;

      if (mode === 'create') {
        const data = await createOrganizerEvent(token, payload);
        savedEvent = data.event;
      } else {
        const data = await updateOrganizerEvent(token, event.id, payload);
        savedEvent = data.event;
      }

      if (selectedFile) {
        try {
          await uploadEventImage(token, savedEvent.id, selectedFile, selectedMime);
        } catch (error) {
          if (error instanceof ApiError && error.status === 401) {
            onSessionExpired();
            onNotice(
              mode === 'create'
                ? 'Your session expired. Your event was created. Log in again to upload the cover image.'
                : 'Your session expired. Your event changes were saved. Log in again to upload the cover image.'
            );
            return;
          }

          // The event is in the database. Keep it and offer a retry.
          setRecovery({
            eventId: savedEvent.id,
            eventTitle: savedEvent.title,
            file: selectedFile,
            mime: selectedMime,
            reason:
              error instanceof ApiError
                ? error.message
                : 'The server did not accept the image.',
          });
          return;
        }
      }

      onNotice(mode === 'create' ? 'Your event was created.' : 'Your event was updated.');
      window.location.hash = '#/organizer';
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401) {
          onSessionExpired();
          onNotice('Your session expired. Log in again.');
          return;
        }

        if (error.status === 403) {
          setFormError('You do not have permission to manage events. Organizer access is required.');
          return;
        }

        if (error.status === 404) {
          setFormError('This event was not found. It may have been deleted or belong to another organizer.');
          return;
        }

        setFormError(error.message);
        if (error.fields) setErrors(error.fields);
      } else {
        setFormError('Could not save the event. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRetryUpload() {
    if (!recovery || retrying) return;
    setRetrying(true);
    setRecoveryError('');

    try {
      await uploadEventImage(token, recovery.eventId, recovery.file, recovery.mime);
      onNotice(
        mode === 'create'
          ? 'Cover image uploaded. Your event is ready.'
          : 'New cover image uploaded.'
      );
      setRecovery(null);
      window.location.hash = '#/organizer';
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        onNotice('Your session expired. Log in again to upload the cover image from the edit page.');
        return;
      }
      setRecoveryError(
        error instanceof ApiError ? error.message : 'The image could not be uploaded. Try again.'
      );
    } finally {
      setRetrying(false);
    }
  }

  if (recovery) {
    return (
      <div className="recovery-panel" role="alert">
        <p className="eyebrow">Image upload failed</p>
        <h2>{mode === 'create' ? 'Your event was created' : 'Your event changes were saved'}</h2>
        <p className="recovery-text">
          {mode === 'create'
            ? `“${recovery.eventTitle}” was created, but its cover image could not be uploaded. Your event is safe in your dashboard.`
            : `“${recovery.eventTitle}” was updated, but the new cover image could not be uploaded. Your event details are saved.`}
        </p>
        <p className="recovery-reason">Reason: {recovery.reason}</p>

        {recoveryError && (
          <p className="form-error" role="alert">
            {recoveryError}
          </p>
        )}

        <div className="recovery-actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={handleRetryUpload}
            disabled={retrying}
          >
            {retrying ? 'Uploading…' : 'Retry image upload'}
          </button>
          <a className="btn btn--outline" href="#/organizer">
            Go to dashboard
          </a>
          <a className="btn btn--outline" href={`#/organizer/events/${recovery.eventId}/edit`}>
            Open event editor
          </a>
        </div>

        <p className="field-hint">
          You can also open this event later and upload the cover image from the edit page.
        </p>
      </div>
    );
  }

  const prefix = isEdit ? `event-${event.id}` : 'new-event';
  const previewSrc = previewUrl || (isEdit ? event.image : '');
  const clearLabel = selectedFile && isEdit ? 'Remove new image' : 'Clear image selection';
  let imageDescriptionId = `${prefix}-image-hint`;
  if (imageError) imageDescriptionId = `${prefix}-image-error`;

  return (
    <form className="event-form auth-form" onSubmit={handleSubmit} noValidate>
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}

      <div className="form-grid">
        <div className="field field--full">
          <label htmlFor={`${prefix}-title`}>Event title</label>
          <input
            id={`${prefix}-title`}
            name="title"
            type="text"
            placeholder="For example, CodeStorm 2026 — College Hackathon"
            value={values.title}
            onChange={(changeEvent) => updateField('title', changeEvent.target.value)}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? `${prefix}-title-error` : undefined}
            disabled={busy}
          />
          {errors.title && (
            <p id={`${prefix}-title-error`} className="field-error">
              {errors.title}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${prefix}-category`}>Category</label>
          <select
            id={`${prefix}-category`}
            name="category"
            value={values.category}
            onChange={(changeEvent) => updateField('category', changeEvent.target.value)}
            aria-invalid={Boolean(errors.category)}
            aria-describedby={errors.category ? `${prefix}-category-error` : undefined}
            disabled={busy}
          >
            <option value="">Select a category</option>
            {EVENT_CATEGORY_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
          {errors.category && (
            <p id={`${prefix}-category-error`} className="field-error">
              {errors.category}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${prefix}-status`}>Status</label>
          <select
            id={`${prefix}-status`}
            name="status"
            value={values.status}
            onChange={(changeEvent) => updateField('status', changeEvent.target.value)}
            aria-invalid={Boolean(errors.status)}
            aria-describedby={
              errors.status ? `${prefix}-status-error` : `${prefix}-status-hint`
            }
            disabled={busy}
          >
            {EVENT_STATUS_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
          {errors.status ? (
            <p id={`${prefix}-status-error`} className="field-error">
              {errors.status}
            </p>
          ) : (
            <p id={`${prefix}-status-hint`} className="field-hint">
              Draft events stay private. Published events can appear in public listings.
            </p>
          )}
        </div>

        <div className="field field--full">
          <label htmlFor={`${prefix}-short-description`}>Short description</label>
          <textarea
            id={`${prefix}-short-description`}
            name="shortDescription"
            rows={3}
            placeholder="One or two lines that describe the event."
            value={values.shortDescription}
            onChange={(changeEvent) => updateField('shortDescription', changeEvent.target.value)}
            aria-invalid={Boolean(errors.shortDescription)}
            aria-describedby={
              errors.shortDescription
                ? `${prefix}-short-description-error`
                : `${prefix}-short-description-hint`
            }
            disabled={busy}
          />
          {errors.shortDescription ? (
            <p id={`${prefix}-short-description-error`} className="field-error">
              {errors.shortDescription}
            </p>
          ) : (
            <p id={`${prefix}-short-description-hint`} className="field-hint">
              Use 10 to 240 characters.
            </p>
          )}
        </div>

        <div className="field field--full">
          <label htmlFor={`${prefix}-description`}>Full description</label>
          <textarea
            id={`${prefix}-description`}
            name="description"
            rows={7}
            placeholder="Describe the schedule, the audience and what guests can expect."
            value={values.description}
            onChange={(changeEvent) => updateField('description', changeEvent.target.value)}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? `${prefix}-description-error` : `${prefix}-description-hint`
            }
            disabled={busy}
          />
          {errors.description ? (
            <p id={`${prefix}-description-error`} className="field-error">
              {errors.description}
            </p>
          ) : (
            <p id={`${prefix}-description-hint`} className="field-hint">
              Use 20 to 5000 characters. Leave a blank line between paragraphs.
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${prefix}-venue`}>Venue</label>
          <input
            id={`${prefix}-venue`}
            name="venue"
            type="text"
            placeholder="Hall, building or address"
            value={values.venue}
            onChange={(changeEvent) => updateField('venue', changeEvent.target.value)}
            aria-invalid={Boolean(errors.venue)}
            aria-describedby={errors.venue ? `${prefix}-venue-error` : undefined}
            disabled={busy}
          />
          {errors.venue && (
            <p id={`${prefix}-venue-error`} className="field-error">
              {errors.venue}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${prefix}-location`}>Location</label>
          <input
            id={`${prefix}-location`}
            name="location"
            type="text"
            placeholder="City, state or region"
            value={values.location}
            onChange={(changeEvent) => updateField('location', changeEvent.target.value)}
            aria-invalid={Boolean(errors.location)}
            aria-describedby={errors.location ? `${prefix}-location-error` : undefined}
            disabled={busy}
          />
          {errors.location && (
            <p id={`${prefix}-location-error`} className="field-error">
              {errors.location}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${prefix}-starts-at`}>Start date and time</label>
          <input
            id={`${prefix}-starts-at`}
            name="startsAt"
            type="datetime-local"
            value={values.startsAt}
            onChange={(changeEvent) => updateField('startsAt', changeEvent.target.value)}
            aria-invalid={Boolean(errors.startsAt)}
            aria-describedby={errors.startsAt ? `${prefix}-starts-at-error` : undefined}
            disabled={busy}
          />
          {errors.startsAt && (
            <p id={`${prefix}-starts-at-error`} className="field-error">
              {errors.startsAt}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${prefix}-ends-at`}>End date and time</label>
          <input
            id={`${prefix}-ends-at`}
            name="endsAt"
            type="datetime-local"
            value={values.endsAt}
            onChange={(changeEvent) => updateField('endsAt', changeEvent.target.value)}
            aria-invalid={Boolean(errors.endsAt)}
            aria-describedby={errors.endsAt ? `${prefix}-ends-at-error` : undefined}
            disabled={busy}
          />
          {errors.endsAt && (
            <p id={`${prefix}-ends-at-error`} className="field-error">
              {errors.endsAt}
            </p>
          )}
        </div>

        <div className="field field--full">
          <label htmlFor={`${prefix}-image`}>
            Cover image <span className="field-optional">(optional)</span>
          </label>
          <input
            key={imageInputKey}
            id={`${prefix}-image`}
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(changeEvent) => {
              const file = changeEvent.target.files?.[0] || null;
              handleImageChange(file);
            }}
            aria-invalid={Boolean(imageError)}
            aria-describedby={imageDescriptionId}
            disabled={busy}
          />
          <p id={`${prefix}-image-hint`} className="field-hint">
            JPEG, PNG or WebP. Maximum size 2 MB.
          </p>
          {imageError && (
            <p id={`${prefix}-image-error`} className="field-error" role="alert">
              {imageError}
            </p>
          )}

          {previewSrc && (
            <div className="image-preview">
              <SmartImage
                src={previewSrc}
                alt="Cover image preview"
                className="image-preview-img"
                loading="eager"
              />
              <div className="image-preview-meta">
                <span className="image-preview-name">
                  {selectedFile ? selectedFile.name : 'Current cover image'}
                </span>
                {selectedFile && (
                  <button
                    type="button"
                    className="text-btn"
                    onClick={clearImage}
                    disabled={busy}
                  >
                    {clearLabel}
                  </button>
                )}
              </div>
            </div>
          )}

          {imageError && (
            <button
              type="button"
              className="text-btn image-clear-btn"
              onClick={clearImage}
              disabled={busy}
            >
              {clearLabel}
            </button>
          )}
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy
            ? mode === 'create'
              ? 'Creating event…'
              : 'Saving changes…'
            : mode === 'create'
              ? 'Create Event'
              : 'Save changes'}
        </button>
        <a className="btn btn--outline" href="#/organizer">
          Cancel
        </a>
      </div>
    </form>
  );
}
