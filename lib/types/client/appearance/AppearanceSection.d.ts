/** The 外观 settings section: 液态玻璃 + 配色与字体 + 动效, saved live. */
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import type { AppearanceInjected } from './contract.ts';
/** Props the renderer binds for the section. */
export type AppearanceSectionProps = PropsRuntime<'settings.section'> & PropsLocale<'ui-custom.appearance'> & InjectFace<AppearanceInjected>;
/**
 * Render the appearance section content.
 * @param props - composed slot props + injected scope actions.
 * @returns the section element tree.
 */
export declare function AppearanceSection({ t, useSettings, setField, setFields, unsetFields, previewField, setLiquid, previewLiquid, motionAvailable, }: AppearanceSectionProps): import("react").JSX.Element;
//# sourceMappingURL=AppearanceSection.d.ts.map