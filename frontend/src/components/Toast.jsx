import { InfoIcon } from './Icons.jsx';

export default function Toast({ message }) {
  if (!message) {
    return null;
  }

  return (
    <div className="toast" role="status" aria-live="polite">
      <InfoIcon width={17} height={17} />
      <span>{message}</span>
    </div>
  );
}
