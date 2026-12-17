'use client'

import type { ReactNode } from 'react'
import { AlignJustify, AlignLeft, Check, Minus, Plus, RotateCcw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import {
  READER_FONT_SIZE,
  type ReaderAlign,
  type ReaderFont,
  type ReaderLineHeight,
  type ReaderPreferences,
  type ReaderTheme,
  type ReaderWidth,
} from '@/lib/reader-preferences'

import { readerSerif } from './reader-fonts'

/** Swatch colours match the theme variables in app/globals.css. */
const THEME_OPTIONS: {
  value: ReaderTheme
  label: string
  background: string
  ink: string
}[] = [
  {
    value: 'auto',
    label: 'Tự động',
    background: 'linear-gradient(135deg, #ffffff 50%, #16181c 50%)',
    ink: '#7b828c',
  },
  { value: 'light', label: 'Sáng', background: '#ffffff', ink: '#1f2328' },
  { value: 'sepia', label: 'Giấy', background: '#f6efe0', ink: '#3d3226' },
  { value: 'green', label: 'Dịu mắt', background: '#e5eddc', ink: '#26332a' },
  { value: 'dark', label: 'Tối', background: '#16181c', ink: '#cdd1d6' },
]

const FONT_OPTIONS: { value: ReaderFont; label: string; sample: string }[] = [
  { value: 'serif', label: 'Có chân', sample: readerSerif.className },
  { value: 'sans', label: 'Không chân', sample: 'font-[family-name:var(--font-inter)]' },
]

const LINE_HEIGHT_OPTIONS: { value: ReaderLineHeight; label: string }[] = [
  { value: 1.6, label: 'Hẹp' },
  { value: 1.8, label: 'Vừa' },
  { value: 2, label: 'Rộng' },
]

const WIDTH_OPTIONS: { value: ReaderWidth; label: string }[] = [
  { value: 'narrow', label: 'Hẹp' },
  { value: 'normal', label: 'Vừa' },
  { value: 'wide', label: 'Rộng' },
]

const ALIGN_OPTIONS: { value: ReaderAlign; label: string; icon: ReactNode }[] = [
  { value: 'left', label: 'Căn trái', icon: <AlignLeft /> },
  { value: 'justify', label: 'Đều hai bên', icon: <AlignJustify /> },
]

interface PanelProps {
  prefs: ReaderPreferences
  theme: ReaderTheme
  /** The text size in use; prefs.fontSize is null while it follows the screen. */
  fontSize: number
  onChange: (patch: Partial<ReaderPreferences>) => void
  onThemeChange: (theme: ReaderTheme) => void
  onReset: () => void
}

interface PopoverProps extends PanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  side: 'top' | 'bottom'
  align?: 'start' | 'center' | 'end'
  /** The button that opens the panel. */
  children: ReactNode
}

export function ReaderSettingsPopover({
  open,
  onOpenChange,
  side,
  align = 'center',
  children,
  ...panel
}: PopoverProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        sideOffset={10}
        collisionPadding={8}
        className="max-h-[var(--radix-popover-content-available-height)] w-[min(22rem,calc(100vw-1rem))] overflow-y-auto p-0"
      >
        <ReaderSettingsPanel {...panel} />
      </PopoverContent>
    </Popover>
  )
}

export function ReaderSettingsPanel({
  prefs,
  theme,
  fontSize,
  onChange,
  onThemeChange,
  onReset,
}: PanelProps) {
  return (
    <div className="space-y-5 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Tùy chỉnh trình đọc</h2>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-xs text-muted-foreground"
          onClick={onReset}
        >
          <RotateCcw />
          Mặc định
        </Button>
      </div>

      <Section title="Màu nền">
        <div role="group" aria-label="Màu nền" className="grid grid-cols-5 gap-1">
          {THEME_OPTIONS.map((option) => {
            const selected = theme === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onThemeChange(option.value)}
                className="flex flex-col items-center gap-1.5 rounded-md py-1 text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    'relative flex h-10 w-10 items-center justify-center rounded-full border border-black/10 text-sm font-semibold shadow-sm',
                    selected && 'ring-2 ring-primary ring-offset-2 ring-offset-popover',
                  )}
                  style={{ background: option.background, color: option.ink }}
                >
                  Aa
                  {selected && (
                    <Check className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-primary p-0.5 text-primary-foreground" />
                  )}
                </span>
                <span
                  className={cn(
                    'text-muted-foreground',
                    selected && 'font-medium text-foreground',
                  )}
                >
                  {option.label}
                </span>
              </button>
            )
          })}
        </div>
      </Section>

      <Section
        title="Cỡ chữ"
        aside={
          prefs.fontSize === null ? `${fontSize}px · theo màn hình` : `${fontSize}px`
        }
      >
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            aria-label="Giảm cỡ chữ"
            disabled={fontSize <= READER_FONT_SIZE.min}
            onClick={() => onChange({ fontSize: fontSize - 1 })}
          >
            <Minus />
          </Button>
          <Slider
            min={READER_FONT_SIZE.min}
            max={READER_FONT_SIZE.max}
            step={1}
            value={[fontSize]}
            onValueChange={([value]) => onChange({ fontSize: value })}
            aria-label="Cỡ chữ"
          />
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 shrink-0"
            aria-label="Tăng cỡ chữ"
            disabled={fontSize >= READER_FONT_SIZE.max}
            onClick={() => onChange({ fontSize: fontSize + 1 })}
          >
            <Plus />
          </Button>
        </div>
      </Section>

      <Section title="Phông chữ">
        <div role="group" aria-label="Phông chữ" className="grid grid-cols-2 gap-2">
          {FONT_OPTIONS.map((option) => {
            const selected = prefs.font === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange({ font: option.value })}
                className={cn(
                  'flex flex-col items-center gap-0.5 rounded-lg border px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  selected && 'border-primary bg-accent text-foreground',
                )}
              >
                <span className={cn('text-2xl leading-tight text-foreground', option.sample)}>
                  Aa
                </span>
                {option.label}
              </button>
            )
          })}
        </div>
      </Section>

      <Section title="Giãn dòng">
        <Segmented
          label="Giãn dòng"
          value={prefs.lineHeight}
          options={LINE_HEIGHT_OPTIONS}
          onChange={(lineHeight) => onChange({ lineHeight })}
        />
      </Section>

      {/* On phones this sets the side margins; on larger screens, how wide the column grows. */}
      <Section title="Độ rộng khung chữ">
        <Segmented
          label="Độ rộng khung chữ"
          value={prefs.width}
          options={WIDTH_OPTIONS}
          onChange={(width) => onChange({ width })}
        />
      </Section>

      <Section title="Căn lề">
        <Segmented
          label="Căn lề"
          value={prefs.align}
          options={ALIGN_OPTIONS}
          onChange={(align) => onChange({ align })}
        />
      </Section>
    </div>
  )
}

function Section({
  title,
  aside,
  className,
  children,
}: {
  title: string
  aside?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section className={className}>
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {title}
        </h3>
        {aside && (
          <span className="text-xs font-medium tabular-nums text-foreground">
            {aside}
          </span>
        )}
      </div>
      {children}
    </section>
  )
}

function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string; icon?: ReactNode }[]
  onChange: (value: T) => void
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-muted p-1"
    >
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex h-8 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5',
              selected && 'bg-background text-foreground shadow-sm',
            )}
          >
            {option.icon}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
