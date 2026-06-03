import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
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
import { useSendMessage, useCreateDraft } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { X, Send, Save, Paperclip } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useRef } from "react";

const composeSchema = z.object({
  to: z.string().min(1, "To address is required"),
  cc: z.string().optional(),
  bcc: z.string().optional(),
  subject: z.string().optional(),
  body: z.string().optional(),
});

type ComposeFormValues = z.infer<typeof composeSchema>;

export default function ComposePage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const sendMessageMutation = useSendMessage();
  const createDraftMutation = useCreateDraft();

  const form = useForm<ComposeFormValues>({
    resolver: zodResolver(composeSchema),
    defaultValues: {
      to: "",
      cc: "",
      bcc: "",
      subject: "",
      body: "",
    },
  });

  const { watch, getValues } = form;
  const formValues = watch();
  const lastSaved = useRef(formValues);

  useEffect(() => {
    const timer = setTimeout(() => {
      const current = getValues();
      if (
        current.to !== lastSaved.current.to ||
        current.subject !== lastSaved.current.subject ||
        current.body !== lastSaved.current.body
      ) {
        if (current.to || current.subject || current.body) {
          // auto-save logic
          createDraftMutation.mutate({
            data: {
              toAddresses: current.to ? current.to.split(",").map(s => s.trim()) : [],
              ccAddresses: current.cc ? current.cc.split(",").map(s => s.trim()) : [],
              bccAddresses: current.bcc ? current.bcc.split(",").map(s => s.trim()) : [],
              subject: current.subject || "",
              body: current.body || "",
            }
          });
          lastSaved.current = current;
        }
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [formValues, getValues, createDraftMutation]);

  function onSubmit(data: ComposeFormValues) {
    sendMessageMutation.mutate(
      {
        data: {
          toAddresses: data.to.split(",").map(s => s.trim()),
          ccAddresses: data.cc ? data.cc.split(",").map(s => s.trim()) : undefined,
          bccAddresses: data.bcc ? data.bcc.split(",").map(s => s.trim()) : undefined,
          subject: data.subject || "No Subject",
          body: data.body || "",
        },
      },
      {
        onSuccess: () => {
          toast({ title: "Message sent", description: "Your message has been sent successfully." });
          setLocation("/inbox");
        },
        onError: () => {
          toast({ title: "Failed to send", description: "There was an error sending your message.", variant: "destructive" });
        }
      }
    );
  }

  return (
    <div className="flex-1 h-full bg-background flex flex-col relative">
      <div className="flex items-center justify-between p-4 border-b bg-card">
        <h1 className="text-xl font-semibold">New Message</h1>
        <Button variant="ghost" size="icon" onClick={() => setLocation("/inbox")}>
          <X className="h-5 w-5" />
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-6 max-w-3xl mx-auto w-full">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 h-full flex flex-col">
            <FormField
              control={form.control}
              name="to"
              render={({ field }) => (
                <FormItem className="flex items-center gap-4 border-b pb-2">
                  <FormLabel className="w-12 text-muted-foreground mt-2">To</FormLabel>
                  <FormControl>
                    <Input placeholder="recipient@example.com" className="border-0 focus-visible:ring-0 px-0 rounded-none shadow-none" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="cc"
              render={({ field }) => (
                <FormItem className="flex items-center gap-4 border-b pb-2">
                  <FormLabel className="w-12 text-muted-foreground mt-2">Cc</FormLabel>
                  <FormControl>
                    <Input placeholder="cc@example.com" className="border-0 focus-visible:ring-0 px-0 rounded-none shadow-none" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem className="flex items-center gap-4 border-b pb-2">
                  <FormLabel className="w-12 text-muted-foreground mt-2">Subject</FormLabel>
                  <FormControl>
                    <Input placeholder="Message subject" className="border-0 focus-visible:ring-0 px-0 rounded-none shadow-none font-semibold" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="body"
              render={({ field }) => (
                <FormItem className="flex-1 flex flex-col pt-4">
                  <FormControl>
                    <Textarea 
                      placeholder="Write your message here..." 
                      className="flex-1 border-0 focus-visible:ring-0 px-0 resize-none shadow-none text-base" 
                      {...field} 
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="flex items-center justify-between pt-4 border-t mt-auto">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {createDraftMutation.isPending ? "Saving draft..." : createDraftMutation.isSuccess ? "Draft saved" : ""}
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="icon">
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Button type="button" variant="secondary" onClick={() => setLocation("/inbox")}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Draft
                </Button>
                <Button type="submit" disabled={sendMessageMutation.isPending}>
                  <Send className="h-4 w-4 mr-2" />
                  {sendMessageMutation.isPending ? "Sending..." : "Send"}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
