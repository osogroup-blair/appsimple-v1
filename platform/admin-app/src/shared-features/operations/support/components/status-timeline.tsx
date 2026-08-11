

export interface StatusTimelineProps {
  ticket: any;
}

export function StatusTimeline({ ticket }: StatusTimelineProps) {
  const isResolved = ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';
  
  // Try to figure out order of events
  const events = [];
  
  // Always starts with OPEN
  events.push({
    status: 'OPEN',
    time: new Date(ticket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    active: true,
    detail: null
  });

  if (ticket.triageResult) {
    events.push({
      status: 'TRIAGING',
      time: new Date(ticket.triageResult.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      active: true,
      detail: `Assigned: ${ticket.triageResult.fixTrack}`
    });
  }

  if (ticket.assignedAgent || ticket.assignedUser) {
    events.push({
      status: 'ASSIGNED',
      time: '—', // Hard to get exact time without history table, rely on sequence
      active: true,
      detail: `To: ${ticket.assignedAgent?.name || ticket.assignedUser?.firstName || 'User'}`
    });
  }

  if (ticket.fixAttempts && ticket.fixAttempts.length > 0) {
    events.push({
      status: 'FIX_IN_PROGRESS',
      time: new Date(ticket.fixAttempts[0].startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      active: true,
      detail: `Tool: ${ticket.fixAttempts[0].toolInvoked}`
    });
  }

  if (isResolved) {
    events.push({
      status: ticket.status,
      time: new Date(ticket.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      active: true,
      detail: 'Completed'
    });
  } else if (ticket.status !== 'OPEN') {
    // If it's something else and not resolved
    events.push({
      status: ticket.status,
      time: 'Current',
      active: true,
      detail: 'Pending action'
    });
  }

  return (
    <div className="pt-2">
      <div className="space-y-4">
        {events.map((event, idx) => {
          const isLast = idx === events.length - 1;
          const isSuccess = event.status === 'RESOLVED' || event.status === 'CLOSED';
          const isError = event.status === 'NEEDS_REVIEW';
          
          return (
            <div key={idx} className="relative flex gap-4">
              {/* Timeline line */}
              {!isLast && (
                <div className="absolute left-[7px] top-5 bottom-[-16px] w-[2px] bg-muted-foreground/20" />
              )}
              
              {/* Dot */}
              <div className="relative mt-1.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-background border-2 shadow-sm 
                ${isSuccess ? 'border-emerald-500' : isError ? 'border-destructive' : 'border-primary'}"
                style={{
                  borderColor: isSuccess ? 'rgb(16 185 129)' : isError ? 'rgb(239 68 68)' : 'currentColor',
                  backgroundColor: isLast ? (isSuccess ? 'rgb(16 185 129)' : isError ? 'rgb(239 68 68)' : 'currentColor') : 'transparent'
                }}
              />
              
              {/* Content */}
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-medium ${isSuccess ? 'text-emerald-500' : isError ? 'text-destructive' : 'text-foreground'}`}>
                    {event.status} {isSuccess && '✅'}
                  </span>
                  <span className="text-xs text-muted-foreground">{event.time}</span>
                </div>
                {event.detail && (
                  <p className="text-xs text-muted-foreground">{event.detail}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
