import { cn } from '@/lib/utils'
import { EyeClosed, EyeIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import React from 'react'
import { InputWithIcon } from './input-with-icon'

const PasswordInput = (props: React.ComponentPropsWithoutRef<'input'>) => {
  const t = useTranslations('COMMONS')
  const [showPassword, setShowPassword] = React.useState(false)
  const { className, ...restProps } = props

  return (
    <InputWithIcon
      type={showPassword ? 'text' : 'password'}
      className={cn('pr-10', className)}
      actionLabel={
        showPassword ? t('hide_password.string') : t('show_password.string')
      }
      ActionComponent={
        showPassword ? (
          <EyeClosed data-testid="eye-closed-icon" size={18} />
        ) : (
          <EyeIcon data-testid="eye-icon" size={18} />
        )
      }
      onActionClick={() => setShowPassword(!showPassword)}
      iconClassName="text-primary-foreground"
      {...restProps}
    />
  )
}

export { PasswordInput }
