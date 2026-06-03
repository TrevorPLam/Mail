import { Link, useLocation } from "wouter";
import { 
  Inbox, 
  Send, 
  FileText, 
  Trash2, 
  AlertOctagon, 
  Star,
  Users,
  Settings,
  Edit
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useGetMailboxStats, useListLabels } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface NavItemProps {
  icon: React.ElementType;
  label: string;
  href: string;
  count?: number;
  isActive: boolean;
}

function NavItem({ icon: Icon, label, href, count, isActive }: NavItemProps) {
  return (
    <Link href={href}>
      <div
        className={cn(
          "flex items-center justify-between px-3 py-2 rounded-md cursor-pointer transition-colors group text-sm font-medium",
          isActive 
            ? "bg-primary text-primary-foreground" 
            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        )}
      >
        <div className="flex items-center gap-3">
          <Icon className={cn("h-4 w-4", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-sidebar-accent-foreground")} />
          <span>{label}</span>
        </div>
        {count !== undefined && count > 0 && (
          <span className={cn(
            "text-xs font-semibold", 
            isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-sidebar-accent-foreground"
          )}>
            {count}
          </span>
        )}
      </div>
    </Link>
  );
}

export function AppSidebar() {
  const [location] = useLocation();
  const { data: stats, isLoading: statsLoading } = useGetMailboxStats();
  const { data: labels, isLoading: labelsLoading } = useListLabels();

  return (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border">
      <div className="p-4 border-b border-sidebar-border flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight text-sidebar-foreground flex items-center gap-2">
          <div className="h-6 w-6 rounded-md bg-primary flex items-center justify-center">
            <Send className="h-3 w-3 text-primary-foreground" />
          </div>
          Mail
        </h1>
      </div>

      <div className="p-3">
        <Link href="/compose">
          <Button className="w-full justify-start gap-2 shadow-sm" size="sm">
            <Edit className="h-4 w-4" />
            New Message
          </Button>
        </Link>
      </div>

      <ScrollArea className="flex-1 px-3">
        <div className="space-y-6 pb-8">
          <div className="space-y-1">
            <NavItem 
              icon={Inbox} 
              label="Inbox" 
              href="/inbox" 
              count={stats?.inboxUnread} 
              isActive={location === "/inbox" || location === "/"} 
            />
            <NavItem 
              icon={Star} 
              label="Starred" 
              href="/inbox/starred" 
              count={stats?.starredTotal} 
              isActive={location === "/inbox/starred"} 
            />
            <NavItem 
              icon={Send} 
              label="Sent" 
              href="/inbox/sent" 
              isActive={location === "/inbox/sent"} 
            />
            <NavItem 
              icon={FileText} 
              label="Drafts" 
              href="/inbox/drafts" 
              count={stats?.draftTotal} 
              isActive={location === "/inbox/drafts"} 
            />
            <NavItem 
              icon={AlertOctagon} 
              label="Spam" 
              href="/inbox/spam" 
              count={stats?.spamUnread} 
              isActive={location === "/inbox/spam"} 
            />
            <NavItem 
              icon={Trash2} 
              label="Trash" 
              href="/inbox/trash" 
              isActive={location === "/inbox/trash"} 
            />
          </div>

          <div>
            <h3 className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Labels
            </h3>
            <div className="space-y-1">
              {labelsLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="px-3 py-2 flex items-center gap-3">
                    <Skeleton className="h-3 w-3 rounded-full" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))
              ) : labels?.map(label => (
                <Link key={label.id} href={`/inbox?label=${label.id}`}>
                  <div className="flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground group">
                    <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: label.color }} />
                    <span>{label.name}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </ScrollArea>

      <div className="p-3 border-t border-sidebar-border space-y-1">
        <NavItem 
          icon={Users} 
          label="Contacts" 
          href="/contacts" 
          isActive={location.startsWith("/contacts")} 
        />
        <NavItem 
          icon={Settings} 
          label="Settings" 
          href="/settings" 
          isActive={location === "/settings"} 
        />
      </div>
    </div>
  );
}
