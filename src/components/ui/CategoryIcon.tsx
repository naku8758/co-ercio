import {
  Briefcase,
  Cpu,
  Dumbbell,
  House,
  Package,
  Shirt,
  Sparkles,
  ToyBrick,
  Watch,
} from 'lucide-react'

const ICONS = {
  Tecnología: Cpu,
  Hogar: House,
  Moda: Shirt,
  Belleza: Sparkles,
  Deportes: Dumbbell,
  Oficina: Briefcase,
  Accesorios: Watch,
  Juguetes: ToyBrick,
} as const

export function CategoryIcon({ name, size = 21 }: { name: string; size?: number }) {
  const Icon = ICONS[name as keyof typeof ICONS] ?? Package
  return <Icon size={size} aria-hidden="true" />
}
