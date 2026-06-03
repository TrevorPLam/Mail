import { useListContacts, useDeleteContact } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, Trash2, Mail, Phone, Building2 } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Link, useLocation } from "wouter";

export default function ContactsPage() {
  const [search, setSearch] = useState("");
  const { data: contacts, isLoading } = useListContacts(
    { search: search || undefined },
    { query: { queryKey: ['contacts', search] } }
  );
  const deleteContactMutation = useDeleteContact();
  const [, setLocation] = useLocation();

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this contact?")) {
      deleteContactMutation.mutate({ id });
    }
  };

  return (
    <div className="flex-1 h-full bg-background flex flex-col">
      <div className="p-6 border-b flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight">Contacts</h1>
          <Button onClick={() => setLocation("/contacts/new")}>
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>
        <div className="relative max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search contacts..." 
            className="pl-9 bg-muted/50 border-none focus-visible:ring-1"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      
      <ScrollArea className="flex-1 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
            <div className="col-span-full text-center text-muted-foreground py-8">Loading contacts...</div>
          ) : contacts?.length === 0 ? (
            <div className="col-span-full text-center text-muted-foreground py-8 border-2 border-dashed rounded-lg">
              <p>No contacts found.</p>
              <Button variant="link" onClick={() => setLocation("/contacts/new")}>Create one now</Button>
            </div>
          ) : (
            contacts?.map((contact) => (
              <div 
                key={contact.id}
                onClick={() => setLocation(`/contacts/${contact.id}`)}
                className="flex items-start gap-4 p-4 border rounded-xl bg-card hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer group"
              >
                <Avatar className="h-12 w-12 border">
                  <AvatarImage src={contact.avatarUrl || undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary font-medium">
                    {contact.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold text-foreground truncate">{contact.name}</h3>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity -mt-1 -mr-1"
                      onClick={(e) => handleDelete(contact.id, e)}
                    >
                      <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                  <div className="text-sm text-muted-foreground mt-1 space-y-1">
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="h-3 w-3 shrink-0" />
                      <span className="truncate">{contact.email}</span>
                    </div>
                    {contact.phone && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Phone className="h-3 w-3 shrink-0" />
                        <span className="truncate">{contact.phone}</span>
                      </div>
                    )}
                    {contact.company && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Building2 className="h-3 w-3 shrink-0" />
                        <span className="truncate">{contact.company}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
