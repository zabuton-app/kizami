import type { ReactNode } from 'react'

interface AppShellProps {
  titleBar: ReactNode
  rail: ReactNode
  children: ReactNode
}

/**
 * The series frame: the chrome color around a rounded content panel, with the
 * title bar on top and the rail on the left. The floors keep the layout from
 * reflowing smaller than it is designed for while the window is still growing
 * back from mini mode (the resize is asynchronous on Wayland). The 450px
 * height floor must stay equal to WINDOW_MIN_CONTENT_HEIGHT in
 * src/shared/types.ts; an arbitrary Tailwind value cannot import it.
 */
export function AppShell({ titleBar, rail, children }: AppShellProps): React.JSX.Element {
  return (
    <div className="flex h-full min-h-[450px] min-w-[280px] flex-col overflow-hidden rounded-window bg-chrome text-fg">
      {titleBar}
      <div className="flex min-h-0 flex-1">
        {rail}
        <main
          data-slot="content-panel"
          className="mb-2 mr-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-panel border border-border bg-bg"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
