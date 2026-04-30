export default function HamburgerButton({ targetId, open, onToggle }) {
  return (
    <button
      className="nav-toggle"
      type="button"
      aria-controls={targetId}
      aria-expanded={open}
      aria-label="Toggle navigation menu"
      onClick={onToggle}
    >
      ☰
    </button>
  )
}
