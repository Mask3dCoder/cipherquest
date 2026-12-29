import { useState } from 'react'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

interface CopyButtonProps {
  value: string
  label?: string
  toastMessage?: string
  variant?: 'outline' | 'ghost' | 'secondary'
  size?: 'sm' | 'xs' | 'default' | 'icon-sm'
  className?: string
  disabled?: boolean
}

export function CopyButton({
  value,
  label = 'Copy',
  toastMessage = 'Copied to clipboard',
  variant = 'outline',
  size = 'sm',
  className,
  disabled,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      toast.success(toastMessage)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('Clipboard access unavailable. Select and copy manually.')
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleCopy}
      disabled={disabled || !value}
      className={className}
      aria-label={label}
    >
      {copied ? (
        <CheckIcon data-icon="inline-start" className="text-primary" />
      ) : (
        <CopyIcon data-icon="inline-start" />
      )}
      {size !== 'icon-sm' && <span>{copied ? 'Copied' : label}</span>}
    </Button>
  )
}
