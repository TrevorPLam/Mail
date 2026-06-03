import { useListThreads, type ListThreadsFolder } from "@workspace/api-client-react";
import { formatDistanceToNow } from "date-fns";
import { Input } from "@/components/ui/input";
import { Search, Star } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface InboxListProps {
  folder: string;
  activeThreadId?: number;
}

export function InboxList({ folder, activeThreadId }: InboxListProps) {
  const [search, setSearch] = useState("");
  const [, setLocation] = useLocation();
  
  const { data, isLoading } = useListThreads(
    { folder: folder as ListThreadsFolder, search: search || undefined },
    { query: { queryKey: ['threads', folder, search] } }
  );

  return (
    <div className="flex flex-col h-full border-r">
      <div className="p-4 border-b space-y-4">
        <h2 className="text-2xl font-bold capitalize tracking-tight">{folder}</h2>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search"
            placeholder="Search messages..." 
            className="pl-9 bg-muted/50 border-none focus-visible:ring-1"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="divide-y">
          {isLoading ? (
            <div className="p-4 text-center text-muted-foreground text-sm">Loading...</div>
          ) : data?.threads.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <p>No messages found.</p>
            </div>
          ) : (
            data?.threads.map((thread) => (
              <div 
                key={thread.id}
                onClick={() => setLocation(`/inbox/${folder}?threadId=${thread.id}`)}
                className={cn(
                  "p-4 cursor-pointer hover:bg-muted/50 transition-colors flex flex-col gap-1 relative",
                  activeThreadId === thread.id ? "bg-muted/80" : "",
                  thread.unreadCount > 0 ? "font-semibold text-foreground" : "text-muted-foreground"
                )}
              >
                {thread.unreadCount > 0 && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-r-full" />
                )}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <span className="truncate">{thread.latestMessage.fromName || thread.latestMessage.fromEmail}</span>
                    {thread.messageCount > 1 && (
                      <Badge variant="secondary" className="px-1.5 py-0 text-[10px] min-w-[20px] justify-center">
                        {thread.messageCount}
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs whitespace-nowrap opacity-70">
                    {formatDistanceToNow(new Date(thread.latestAt), { addSuffix: true })}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm truncate font-medium">{thread.subject || "No Subject"}</span>
                  {thread.isStarred && <Star className="h-3 w-3 fill-yellow-400 text-yellow-400 shrink-0" />}
                </div>
                <span className="text-sm truncate opacity-80 font-normal">
                  {thread.latestMessage.bodyText}
                </span>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
