// Near-miss: the same component, but the hook runs after the return in the if block.
function useLabel() {
  return "Save";
}

export function Widget({ hidden }) {
  if (hidden) {
    return <span />;
  }
  const label = useLabel();
  return <button type="button">{label}</button>;
}
