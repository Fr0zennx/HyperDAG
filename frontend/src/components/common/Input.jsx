const Input = ({
  label,
  error,
  helper,
  icon,
  rightElement,
  fullWidth = true,
  className = '',
  ...props
}) => {
  return (
    <div className={`${fullWidth ? 'w-full' : ''}`}>
      {label && (
        <label className="block text-sm font-medium text-primary mb-2">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            {icon}
          </div>
        )}
        <input
          className={`
            bg-background border-2 border-primary/30 rounded-lg px-4 py-3
            text-white placeholder-gray-500
            focus:outline-none focus:border-primary focus:shadow-glow
            transition-all duration-200
            ${icon ? 'pl-10' : ''}
            ${rightElement ? 'pr-20' : ''}
            ${error ? 'border-danger focus:border-danger' : ''}
            ${fullWidth ? 'w-full' : ''}
            ${className}
          `}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            {rightElement}
          </div>
        )}
      </div>
      {helper && !error && (
        <p className="mt-1 text-sm text-primary">{helper}</p>
      )}
      {error && (
        <p className="mt-1 text-sm text-primary">{error}</p>
      )}
    </div>
  );
};

export default Input;








