/**
 * composeName — single source of truth for member name rendering.
 *
 * Every component that displays a member's name must use this function.
 * Never concatenate rank + display_name inline in any component.
 *
 * @param rankName    The rank's name, e.g. "Lance Corporal"
 * @param displayName The member's base display_name, e.g. "Diggy"
 * @returns           Composed name, e.g. "Lance Corporal Diggy"
 */
export function composeName(rankName: string | null | undefined, displayName: string): string {
  if (!rankName) return displayName
  return `${rankName} ${displayName}`
}
