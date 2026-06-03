import { useRoute } from "wouter";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { InboxList } from "@/components/inbox-list";
import { ThreadDetail } from "@/components/thread-detail";

export default function InboxPage() {
  const [match, params] = useRoute("/inbox/:folder?");
  const folder = params?.folder || "inbox";
  
  // We'll use a URL param for thread reading if we want to show it in the third column.
  // Actually, wouter doesn't have nested routing cleanly without sub-routers.
  // Let's just render the Thread detail if a query param `threadId` is present, or a separate route.
  
  // We will build the 2-panel split here: List | Detail
  const urlParams = new URLSearchParams(window.location.search);
  const threadId = urlParams.get("threadId");

  return (
    <ResizablePanelGroup direction="horizontal" className="h-full">
      <ResizablePanel defaultSize={40} minSize={30} maxSize={50} className="flex flex-col bg-background">
        <InboxList folder={folder} activeThreadId={threadId ? parseInt(threadId) : undefined} />
      </ResizablePanel>
      
      <ResizableHandle withHandle />
      
      <ResizablePanel defaultSize={60} className="flex flex-col bg-card relative">
        {threadId ? (
          <ThreadDetail id={parseInt(threadId)} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center space-y-4">
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-50"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
            </div>
            <div>
              <p className="font-medium text-foreground">No message selected</p>
              <p className="text-sm">Select a message from the list to read it</p>
            </div>
          </div>
        )}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
