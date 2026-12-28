interface Choice<Value extends string> {
  value: Value
  label: string
  hint: string
}

interface ChoiceCardsProps<Value extends string> {
  legend: string
  name: string
  choices: Choice<Value>[]
  selectedValue: Value
  onChange: (value: Value) => void
}

/** Radio buttons shown as two side-by-side cards. */
export function ChoiceCards<Value extends string>({
  legend,
  name,
  choices,
  selectedValue,
  onChange,
}: ChoiceCardsProps<Value>) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="grid grid-cols-2 gap-3">
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-3 has-checked:border-berry has-checked:bg-soft"
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={selectedValue === choice.value}
              onChange={() => onChange(choice.value)}
              className="mt-1 size-4 shrink-0 accent-berry"
            />
            <span>
              <span className="block font-semibold">{choice.label}</span>
              <span className="block text-sm text-muted">{choice.hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
