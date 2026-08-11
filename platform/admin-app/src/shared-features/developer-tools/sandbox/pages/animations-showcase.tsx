import { useState } from "react";
import { 
  Button,
  Separator,
  Card,
  CardContent,
} from "@appsimple/ui";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Bell, Mail, MessageSquare, Activity } from "lucide-react";

export function AnimationsShowcase() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [items, setItems] = useState([1, 2, 3]);

  const addItem = () => setItems([...items, items.length ? Math.max(...items) + 1 : 1]);
  const removeItem = (id: number) => setItems(items.filter(item => item !== id));

  return (
    <div className="space-y-10 pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">UX Polish & Animations</h1>
        <p className="text-muted-foreground mt-2">Demonstrating micro-interactions, layout transitions, and presence using Framer Motion.</p>
      </div>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Layout Transitions</h2>
        <p className="text-sm text-muted-foreground max-w-2xl mb-6">
          Elements automatically and smoothly animate to their new positions when their geometric properties change.
        </p>

        <div className="border bg-card/30 rounded-xl p-8 max-w-xl min-h-[300px] flex items-start">
          <motion.div 
            layout 
            className="bg-card border shadow-sm rounded-xl overflow-hidden cursor-pointer w-full"
            onClick={() => setIsExpanded(!isExpanded)}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <motion.div layout className="p-6 flex items-center gap-4">
              <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center shrink-0 text-primary">
                <Bell className="h-6 w-6" />
              </div>
              <motion.div layout className="flex-1">
                <motion.h3 layout="position" className="font-semibold text-lg">Notification Preferences</motion.h3>
                <motion.p layout="position" className="text-sm text-muted-foreground">Click to {isExpanded ? 'collapse' : 'expand'} settings</motion.p>
              </motion.div>
            </motion.div>

            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="px-6 pb-6 pt-2 space-y-4 border-t mt-2">
                     <div className="flex items-center justify-between">
                       <div className="flex items-center gap-3">
                         <Mail className="h-4 w-4 text-muted-foreground" />
                         <span className="text-sm font-medium">Email Digest</span>
                       </div>
                       <div className="h-5 w-9 bg-primary rounded-full relative"><div className="h-4 w-4 bg-white rounded-full absolute right-0.5 top-0.5 shadow-sm" /></div>
                     </div>
                     <div className="flex items-center justify-between">
                       <div className="flex items-center gap-3">
                         <MessageSquare className="h-4 w-4 text-muted-foreground" />
                         <span className="text-sm font-medium">Push Notifications</span>
                       </div>
                       <div className="h-5 w-9 bg-muted rounded-full relative"><div className="h-4 w-4 bg-white rounded-full absolute left-0.5 top-0.5 shadow-sm" /></div>
                     </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Animate Presence (Enter/Exit)</h2>
        <p className="text-sm text-muted-foreground max-w-2xl mb-6">
          Smooth entry and exit animations when adding or removing elements from the DOM.
        </p>
        
        <div className="border bg-card/30 rounded-xl p-8 max-w-xl min-h-[300px]">
          <div className="mb-6">
            <Button onClick={addItem}>Add Task</Button>
          </div>
          
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {items.map(item => (
                <motion.div
                  key={item}
                  layout
                  initial={{ scale: 0.8, opacity: 0, x: -20 }}
                  animate={{ scale: 1, opacity: 1, x: 0 }}
                  exit={{ scale: 0.8, opacity: 0, x: 20 }}
                  transition={{ type: "spring", stiffness: 400, damping: 25 }}
                >
                  <Card>
                    <CardContent className="p-4 flex flex-row items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-6 w-6 rounded-full border border-primary/50 flex items-center justify-center text-primary/50">
                           <Check className="h-3 w-3" />
                        </div>
                        <span className="font-medium text-sm">Example Task #{item}</span>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0" onClick={() => removeItem(item)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
            {items.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No tasks. Add one to see it animate!</p>
            )}
          </div>
        </div>
      </section>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Micro-interactions (Hover/Tap)</h2>
        <p className="text-sm text-muted-foreground max-w-2xl mb-6">
          Subtle feedback when interacting with elements to make the UI feel alive and physical.
        </p>

        <div className="flex flex-wrap gap-8">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="flex h-32 w-32 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-semibold shadow-lg"
          >
            Press Me
          </motion.button>

          <motion.div
            whileHover={{ y: -8, boxShadow: "0px 15px 30px rgba(0,0,0,0.1)" }}
            className="flex h-32 w-48 flex-col items-center justify-center rounded-2xl bg-card border shadow-sm transition-colors cursor-pointer"
          >
            <div className="h-8 w-8 bg-blue-500/10 text-blue-500 rounded-full flex items-center justify-center mb-2">
              <Activity className="h-4 w-4" />
            </div>
            <span className="font-medium">Hover Lift</span>
          </motion.div>
        </div>
      </section>

    </div>
  );
}
