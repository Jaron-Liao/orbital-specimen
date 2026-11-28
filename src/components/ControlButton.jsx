import Icon from './Icon';

export default function ControlButton({
  icon,
  children,
  active,
  disabled = false,
  onClick,
  title,
}) {
  const isToggle = typeof active === 'boolean';

  return (
    <button
      type="button"
      className="control-button"
      aria-pressed={isToggle ? active : undefined}
      disabled={disabled}
      onClick={onClick}
      title={title}
    >
      <Icon name={icon} size={19} />
      <span>{children}</span>
    </button>
  );
}
