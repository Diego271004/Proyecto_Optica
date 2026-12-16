export default function Button({
  type = 'button',
  onClick,
  disabled = false,
  children,
  className = '',
  variant = 'primary',
  ...props
}) {
  const baseStyles = 'sigeo-accion inline-flex items-center justify-center gap-2 px-4 py-2 text-sm';

  let variantStyles = 'bg-brand-solid hover:bg-brand-solid-hover text-on-brand disabled:bg-gray-400 disabled:cursor-not-allowed';

  if (variant === 'secondary') {
    variantStyles = 'bg-surface hover:bg-tint text-ink border border-line disabled:opacity-50 disabled:cursor-not-allowed';
  } else if (variant === 'success') {
    variantStyles = 'bg-ok-solid hover:bg-ok-solid-hover text-white disabled:bg-gray-400 disabled:cursor-not-allowed';
  } else if (variant === 'dark') {
    variantStyles = 'bg-ink hover:bg-ink/90 text-surface disabled:bg-gray-400 disabled:cursor-not-allowed';
  }

  return (
    <button
      {...props}
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${variantStyles} ${className}`}
    >
      {children}
    </button>
  );
}
