import { SECTION_COLORS } from '../services/sectionColors.js'

export default function ColorPicker({ name, value, onChange }) {
  return (
    <fieldset className="swatches">
      <legend>اللون</legend>
      {SECTION_COLORS.map(({ value: color, label }) => (
        <label key={color} className="swatch" style={{ '--swatch': color }}>
          <input
            type="radio"
            name={name}
            value={color}
            checked={value === color}
            onChange={() => onChange(color)}
          />
          <span className="swatch__dot" />
          <span className="sr-only">{label}</span>
        </label>
      ))}
    </fieldset>
  )
}
