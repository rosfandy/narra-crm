// Every workspace-owned query spreads this into its `where` clause.
export const scopeTo = (workspaceId: string) => ({ workspaceId })
