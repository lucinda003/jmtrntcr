function ErrorMessage({ message, onRetry }) {
  return (
    <div className="error-message">
      <p>{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-sm btn-primary">
          Retry
        </button>
      )}
    </div>
  );
}

export default ErrorMessage;
