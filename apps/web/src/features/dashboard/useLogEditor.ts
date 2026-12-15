import { useSearchParams } from 'react-router'

// Dashboard shortcuts and the tool's own Log button open the same editor.
// Replace the location on close so Back can't reopen a submitted draft.
export function useLogEditor() {
  const [params, setParams] = useSearchParams()
  function setEditing(editing: boolean) {
    const next = new URLSearchParams(params)
    if (editing) next.set('action', 'log')
    else next.delete('action')
    setParams(next, { replace: true, preventScrollReset: true })
  }
  return [params.get('action') === 'log', setEditing] as const
}
