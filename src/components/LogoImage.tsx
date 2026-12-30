import { cn } from "cn"

import type { Logo } from "@/game/types"

export function logoAddress(logo: Logo): string {
  return `${import.meta.env.BASE_URL}logos/${logo.image}`
}

/** The gray behind each logo keeps both white and black ones visible. */
export function LogoImage({
  className,
  logo,
  ...props
}: { logo: Logo } & React.ComponentProps<"img">) {
  return (
    <img
      src={logoAddress(logo)}
      alt={logo.description}
      width={1024}
      height={1024}
      draggable={false}
      className={cn("aspect-square h-auto rounded-xl bg-logo-panel object-contain", className)}
      {...props}
    />
  )
}
