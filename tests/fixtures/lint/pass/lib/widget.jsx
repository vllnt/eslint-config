// A `.jsx` component gets the same overrides as a `.tsx` one.
function useLabel() {
  return "Save";
}

export function Widget({ hidden }) {
  const label = useLabel();
  if (hidden) {
    return <span />;
  }
  return <button type="button">{label}</button>;
}
