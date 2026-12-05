interface PipelineProgressProps {
  stages: string[]
  current: number
}

// current is 1-based: stages before it are complete, stages after it are upcoming.
export function PipelineProgress({ stages, current }: PipelineProgressProps) {
  return (
    <div className="mt-5 border-t border-[#f1f2f4] pt-3">
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-gray-500">
        <span className="text-[10px] tracking-wider text-gray-400 uppercase">Pipeline Progression</span>
        <span>
          Stage {current} of {stages.length}
        </span>
      </div>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}>
        {stages.map((stage, i) => {
          const index = i + 1
          const done = index < current
          const active = index === current
          return (
            <div key={stage} className={index > current ? 'flex flex-col gap-1 opacity-60' : 'flex flex-col gap-1'}>
              <div className={done ? 'h-1.5 rounded-full bg-emerald-600' : active ? 'h-1.5 rounded-full bg-blue-600' : 'h-1.5 rounded-full bg-gray-200'} />
              <div className="flex items-center justify-between px-0.5">
                <span className={active ? 'text-[11px] font-semibold text-blue-700' : 'text-[11px] font-medium text-gray-600'}>
                  {index}. {stage}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
