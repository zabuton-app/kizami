import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { CssThemes } from '@/hooks/useCssThemes'
import type { CustomCss } from '@/hooks/useCustomCss'
import { SettingsView } from '@/views/SettingsView'
import { t } from '../../../shared/i18n'
import type { Language, Settings as SettingsData } from '../../../shared/types'
import { SettingsModal, SETTINGS_MODAL_TITLE_ID } from './SettingsModal'

interface SettingsProps {
  settings: SettingsData
  language: Language
  cssThemes: CssThemes
  customCss: CustomCss
  onUpdate: (patch: Partial<SettingsData>) => void
  onClose: () => void
}

/**
 * The settings route: the series modal over the main view, which stays
 * mounted behind it. The legacy settings body still renders inside for now;
 * #21's later steps rebuild it as the series sections.
 */
export function Settings({ language, onClose, ...body }: SettingsProps): React.JSX.Element {
  return (
    <SettingsModal onClose={onClose}>
      <header className="flex items-center gap-3 border-b border-border bg-bg px-4 py-2.5">
        <span id={SETTINGS_MODAL_TITLE_ID} className="text-sm font-semibold text-bright-fg">
          {t(language, 'settings.title')}
        </span>
        <Button
          variant="ghost"
          size="compact"
          className="ml-auto"
          onClick={onClose}
          title={`${t(language, 'settings.close')} (Esc)`}
        >
          <X />
        </Button>
      </header>
      <ScrollArea className="min-h-0 flex-1" viewportClassName="p-4 pb-6">
        <SettingsView language={language} {...body} />
      </ScrollArea>
    </SettingsModal>
  )
}
