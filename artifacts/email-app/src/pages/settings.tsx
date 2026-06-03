import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Monitor, Moon, Sun } from "lucide-react";

const settingsSchema = z.object({
  displayName: z.string().min(2).max(50),
  signature: z.string().max(500),
  replyAllDefault: z.boolean(),
  theme: z.enum(["light", "dark", "system"]),
});

type SettingsValues = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      displayName: "Jane Doe",
      signature: "Best regards,\nJane Doe",
      replyAllDefault: false,
      theme: theme as SettingsValues["theme"],
    },
  });

  function onSubmit(data: SettingsValues) {
    setTheme(data.theme);
    toast({
      title: "Settings updated",
      description: "Your preferences have been saved successfully.",
    });
  }

  return (
    <div className="flex-1 h-full bg-background overflow-auto p-8 max-w-4xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-2">Manage your account settings and preferences.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Profile</h2>
            <Separator />
            <div className="grid gap-6 md:grid-cols-2">
              <FormField
                control={form.control}
                name="displayName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormDescription>
                      This is the name that will appear when you send emails.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="signature"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Signature</FormLabel>
                  <FormControl>
                    <textarea 
                      className="flex min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50" 
                      {...field} 
                    />
                  </FormControl>
                  <FormDescription>
                    Automatically appended to the end of all outgoing messages.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-4 pt-4">
            <h2 className="text-xl font-semibold">Preferences</h2>
            <Separator />
            
            <FormField
              control={form.control}
              name="theme"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Appearance</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-[240px]">
                        <SelectValue placeholder="Select a theme" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="light">
                        <div className="flex items-center gap-2"><Sun className="h-4 w-4"/> Light</div>
                      </SelectItem>
                      <SelectItem value="dark">
                        <div className="flex items-center gap-2"><Moon className="h-4 w-4"/> Dark</div>
                      </SelectItem>
                      <SelectItem value="system">
                        <div className="flex items-center gap-2"><Monitor className="h-4 w-4"/> System</div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>Select the theme for the application.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="replyAllDefault"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 shadow-sm bg-card">
                  <div className="space-y-0.5">
                    <FormLabel>Default to Reply All</FormLabel>
                    <FormDescription>
                      When replying to a message with multiple recipients, default to replying to everyone.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <div className="pt-6">
            <Button type="submit">Save Settings</Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
