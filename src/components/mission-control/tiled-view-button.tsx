'use client'

import { LayoutGrid, LayoutPanelTop } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface TiledViewButtonProps {
  isActive: boolean
  onToggle: () => void
}

export function TiledViewButton({ isActive, onToggle }: TiledViewButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={isActive ? 'default' : 'outline'}
          size="icon-sm"
          onClick={onToggle}
          aria-label={isActive ? 'Switch to card grid' : 'Switch to tiled view'}
        >
          {isActive ? (
            <LayoutGrid className="size-4" />
          ) : (
            <LayoutPanelTop className="size-4" />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {isActive ? 'Card grid view' : 'Tiled multi-agent view'}
      </TooltipContent>
    </Tooltip>
  )
}
