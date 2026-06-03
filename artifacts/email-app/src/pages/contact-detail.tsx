import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGetContact, useCreateContact, useUpdateContact } from "@workspace/api-client-react";
import { useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Save, Trash2, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const contactSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  company: z.string().optional(),
  notes: z.string().optional(),
  avatarUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export default function ContactDetailPage() {
  const [, params] = useRoute("/contacts/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const isNew = !params?.id || params.id === "new";
  const contactId = isNew ? 0 : parseInt(params.id as string);

  const { data: contact, isLoading } = useGetContact(contactId, {
    query: { queryKey: ['contact', contactId], enabled: !isNew }
  });

  const createMutation = useCreateContact();
  const updateMutation = useUpdateContact();

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      company: "",
      notes: "",
      avatarUrl: "",
    },
  });

  useEffect(() => {
    if (contact && !isNew) {
      form.reset({
        name: contact.name,
        email: contact.email,
        phone: contact.phone || "",
        company: contact.company || "",
        notes: contact.notes || "",
        avatarUrl: contact.avatarUrl || "",
      });
    }
  }, [contact, isNew, form]);

  const onSubmit = (data: ContactFormValues) => {
    if (isNew) {
      createMutation.mutate({ data }, {
        onSuccess: () => {
          toast({ title: "Contact created successfully" });
          setLocation("/contacts");
        },
        onError: () => toast({ title: "Failed to create contact", variant: "destructive" })
      });
    } else {
      updateMutation.mutate({ id: contactId, data }, {
        onSuccess: () => {
          toast({ title: "Contact updated successfully" });
          setLocation("/contacts");
        },
        onError: () => toast({ title: "Failed to update contact", variant: "destructive" })
      });
    }
  };

  if (isLoading) return <div className="p-8">Loading...</div>;

  return (
    <div className="flex-1 h-full bg-background overflow-auto">
      <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/contacts")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold">{isNew ? "New Contact" : "Edit Contact"}</h1>
        </div>
      </div>

      <div className="p-8 max-w-2xl mx-auto w-full">
        <div className="flex items-center gap-6 mb-8">
          <Avatar className="h-24 w-24 border-2">
            <AvatarImage src={form.watch("avatarUrl") || undefined} />
            <AvatarFallback className="text-2xl bg-primary/10 text-primary">
              {form.watch("name") ? form.watch("name").charAt(0).toUpperCase() : <User className="h-10 w-10 text-muted-foreground" />}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <h2 className="text-2xl font-bold">{form.watch("name") || "New Contact"}</h2>
            <p className="text-muted-foreground">{form.watch("email") || "No email"}</p>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="john@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input type="tel" placeholder="+1 (555) 000-0000" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company</FormLabel>
                    <FormControl>
                      <Input placeholder="Acme Inc." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="avatarUrl"
                render={({ field }) => (
                  <FormItem className="col-span-full">
                    <FormLabel>Avatar URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com/avatar.jpg" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem className="col-span-full">
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Any additional notes about this contact..." className="resize-none min-h-[100px]" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="flex items-center justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setLocation("/contacts")}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                <Save className="h-4 w-4 mr-2" />
                {isNew ? "Create Contact" : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
