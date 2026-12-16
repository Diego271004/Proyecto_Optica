export default function FormMessage({ type, message }) {
  if (!message) return null;

  const isSuccess = type === 'success';

  return (
    <div
      className={`p-3 rounded font-medium text-sm mb-4 border ${
        isSuccess
          ? 'bg-ok-bg text-ok border-ok-line'
          : 'bg-danger-bg text-danger border-danger'
      }`}
    >
      {message}
    </div>
  );
}
