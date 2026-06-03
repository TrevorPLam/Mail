import { useGetThread, useUpdateMessage, useReplyToMessage } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CornerUpLeft, MoreVertical, ReplyAll, Star, Trash2 } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";

export function ThreadDetail({ id }: { id: number }) {
  const { data: thread, isLoading } = useGetThread(id, {
    query: { queryKey: ['thread', id], enabled: !!id }
  });
  
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyBody, setReplyBody] = useState("");
  
  const replyMutation = useReplyToMessage();
  const updateMessageMutation = useUpdateMessage();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Mark unread messages as read
  useEffect(() => {
    if (thread?.messages) {
      thread.messages.forEach(msg => {
        if (!msg.isRead) {
          updateMessageMutation.mutate({ id: msg.id, data: { isRead: true } });
        }
      });
    }
  }, [thread?.messages]);

  if (isLoading) {
    return <div className="flex-1 flex items-center justify-center">Loading thread...</div>;
  }

  if (!thread) return null;

  const handleReply = (messageId: number) => {
    replyMutation.mutate({
      id: messageId,
      data: { body: replyBody }
    }, {
      onSuccess: () => {
        setReplyingTo(null);
        setReplyBody("");
      }
    });
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
      <div className="p-4 border-b flex items-center justify-between shrink-0 bg-card z-10 shadow-sm">
        <h2 className="text-xl font-bold tracking-tight truncate pr-4">{thread.subject || "No Subject"}</h2>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="icon">
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="p-6 space-y-8" ref={scrollRef}>
          {thread.messages.map((message, index) => (
            <div key={message.id} className="group relative">
              {index > 0 && <Separator className="mb-8 absolute -top-4 left-0 right-0" />}
              
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {(message.fromName || message.fromEmail).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{message.fromName || message.fromEmail}</span>
                      <span className="text-xs text-muted-foreground">&lt;{message.fromEmail}&gt;</span>
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 flex gap-1">
                      to {message.toAddresses.join(", ")}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(message.createdAt), "MMM d, yyyy, h:mm a")}
                  </span>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center bg-background border rounded-md shadow-sm">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setReplyingTo(message.id)}>
                      <CornerUpLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8"
                      onClick={() => updateMessageMutation.mutate({ id: message.id, data: { isStarred: !message.isStarred }})}
                    >
                      <Star className={`h-3.5 w-3.5 ${message.isStarred ? 'fill-yellow-400 text-yellow-400' : ''}`} />
                    </Button>
                  </div>
                </div>
              </div>
              
              <div 
                className="prose prose-sm dark:prose-invert max-w-none text-foreground/90 pl-14"
                dangerouslySetInnerHTML={{ __html: message.body }}
              />

              {replyingTo === message.id && (
                <div className="mt-6 pl-14">
                  <div className="border rounded-lg shadow-sm bg-card overflow-hidden focus-within:ring-1 focus-within:ring-ring focus-within:border-primary transition-all">
                    <Textarea 
                      autoFocus
                      placeholder="Write your reply..."
                      className="border-0 focus-visible:ring-0 min-h-[120px] resize-y bg-transparent"
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                    />
                    <div className="p-2 bg-muted/30 flex items-center justify-between border-t">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" className="h-8 text-muted-foreground"><CornerUpLeft className="h-4 w-4 mr-1"/> Reply</Button>
                        <Button variant="ghost" size="sm" className="h-8 text-muted-foreground"><ReplyAll className="h-4 w-4 mr-1"/> Reply all</Button>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setReplyingTo(null)}>Cancel</Button>
                        <Button size="sm" onClick={() => handleReply(message.id)} disabled={!replyBody.trim() || replyMutation.isPending}>
                          {replyMutation.isPending ? "Sending..." : "Send"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
          
          {replyingTo === null && (
             <div className="pl-14 pt-4">
               <Button variant="outline" className="text-muted-foreground" onClick={() => setReplyingTo(thread.messages[thread.messages.length - 1].id)}>
                 <CornerUpLeft className="h-4 w-4 mr-2" />
                 Reply to thread
               </Button>
             </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
