import React, { useState, useEffect } from 'react';
import { XIcon, CameraIcon, Loader2, InfoIcon, ShieldAlert } from 'lucide-react';
import { useBugReporter, type ReproStep } from './bug-reporter-provider';
import { Button } from '../button';
import { Input } from '../input';
import { Textarea } from '../textarea';
import { Label } from '../label';

export const BugReporterModal = () => {
  const { isModalOpen, closeModal, submitBug, captureScreenshot, consoleErrors } = useBugReporter();
  
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [reproSteps, setReproSteps] = useState<ReproStep[]>([{ action: '' }]);
  const [screenshots, setScreenshots] = useState<string[]>([]);
  
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Take a default auto-screenshot on mount if it's the first time
  useEffect(() => {
    if (isModalOpen && screenshots.length === 0 && !isCapturing) {
      handleCaptureScreenshot();
    }
  }, [isModalOpen]);

  const handleCaptureScreenshot = async () => {
    setIsCapturing(true);
    const image = await captureScreenshot();
    if (image) {
      setScreenshots(prev => [...prev, image]);
    }
    setIsCapturing(false);
  };

  const removeScreenshot = (index: number) => {
    setScreenshots(prev => prev.filter((_, i) => i !== index));
  };

  const updateReproStep = (index: number, value: string) => {
    const newSteps = [...reproSteps];
    newSteps[index].action = value;
    setReproSteps(newSteps);
  };

  const addReproStep = () => {
    setReproSteps([...reproSteps, { action: '' }]);
  };

  const removeReproStep = (index: number) => {
    if (reproSteps.length === 1) return;
    setReproSteps(reproSteps.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      // Filter out empty steps
      const filteredSteps = reproSteps.filter(s => s.action.trim() !== '');

      await submitBug({
        subject,
        description,
        type: 'BUG',
        severity: consoleErrors.length > 0 ? 'DEGRADED' : 'COSMETIC',
        source: 'WIDGET',
        reproSteps: filteredSteps,
        screenshots
      });

      setSuccess(true);
      setTimeout(() => {
        closeModal();
        setSuccess(false);
        setSubject('');
        setDescription('');
        setReproSteps([{ action: '' }]);
        setScreenshots([]);
      }, 2000);

    } catch (err: any) {
      setError(err.message || 'An error occurred while submitting the bug report');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isModalOpen) return null;

  if (success) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm">
        <div className="flex flex-col items-center justify-center space-y-4 rounded-xl border bg-card p-10 shadow-2xl text-card-foreground">
          <div className="rounded-full bg-green-500/20 p-4">
             <ShieldAlert className="h-10 w-10 text-green-500" />
          </div>
          <h2 className="text-xl font-bold">Bug Captured Successfully</h2>
          <p className="text-muted-foreground text-center max-w-[300px]">
            The AI Triage agent is analyzing your report. It will attempt an auto-fix shortly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div id="bug-reporter-modal" className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-in fade-in zoom-in-95">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-2xl flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
             <h2 className="text-lg font-semibold flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-destructive" />
                Report a Bug
             </h2>
             <p className="text-sm text-muted-foreground">Capture contextual data instantly to aid resolution</p>
          </div>
          <Button variant="ghost" size="icon" onClick={closeModal} className="h-8 w-8 rounded-full rounded-r-none">
            <XIcon className="h-4 w-4" />
          </Button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="bg-destructive/15 text-destructive text-sm p-3 rounded-md border border-destructive/20 mb-4">
              <strong className="block mb-1">Submission Failed</strong>
              {error}
            </div>
          )}

          <div className="grid gap-2">
             <Label htmlFor="subject">Subject</Label>
             <Input 
                id="subject" 
                placeholder="Briefly describe what went wrong..." 
                value={subject}
                onChange={e => setSubject(e.target.value)}
                required
             />
          </div>

          <div className="grid gap-2">
             <Label htmlFor="description">Expected vs Actual Behavior</Label>
             <Textarea 
                id="description" 
                placeholder="What did you expect to happen, and what actually happened?" 
                value={description}
                onChange={e => setDescription(e.target.value)}
                required
                className="min-h-[100px]"
             />
          </div>

          <div className="space-y-4">
             <Label>Reproduction Steps</Label>
             {reproSteps.map((step, idx) => (
                <div key={idx} className="flex items-center gap-2">
                   <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                     {idx + 1}
                   </span>
                   <Input 
                     placeholder="e.g. Clicked the submit button on the form"
                     value={step.action}
                     onChange={e => updateReproStep(idx, e.target.value)}
                   />
                   {reproSteps.length > 1 && (
                     <Button variant="ghost" size="icon" onClick={() => removeReproStep(idx)}>
                        <XIcon className="h-4 w-4" />
                     </Button>
                   )}
                </div>
             ))}
             <Button variant="outline" size="sm" onClick={addReproStep} className="mt-2 text-xs">
                + Add Step
             </Button>
          </div>

          <div className="space-y-4 border-t pt-4">
             <div className="flex items-center justify-between">
                <Label>Contextual Evidence</Label>
                <Button 
                   variant="secondary" 
                   size="sm" 
                   onClick={handleCaptureScreenshot}
                   disabled={isCapturing}
                >
                   {isCapturing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CameraIcon className="w-4 h-4 mr-2" />}
                   Add Screenshot
                </Button>
             </div>
             
             {screenshots.length > 0 && (
               <div className="flex gap-4 overflow-x-auto py-2">
                 {screenshots.map((src, i) => (
                    <div key={i} className="relative shrink-0 w-40 h-24 rounded-md overflow-hidden border group">
                       <img src={src} className="object-cover w-full h-full" alt="Screenshot snippet" />
                       <Button 
                          variant="destructive" size="icon" 
                          className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeScreenshot(i)}
                       >
                         <XIcon className="h-3 w-3" />
                       </Button>
                    </div>
                 ))}
               </div>
             )}
          </div>

          <div className="bg-primary/5 text-primary p-4 rounded-md border border-primary/20">
            <div className="flex flex-row items-center gap-2 font-semibold mb-2">
               <InfoIcon className="h-4 w-4" />
               <h4>Auto-captured Context</h4>
            </div>
            <div className="text-xs space-y-1">
               <p>• {consoleErrors.length} Console Errors detected</p>
               <p>• DOM Environment Snapshotted</p>
               <p>• Route Identity: {window.location.pathname}</p>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t bg-muted/30 p-4">
           <Button variant="ghost" onClick={closeModal} disabled={isSubmitting}>Cancel</Button>
           <Button onClick={handleSubmit} disabled={isSubmitting || !subject.trim() || !description.trim()}>
             {isSubmitting ? (
               <>
                 <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                 Analyzing...
               </>
             ) : (
               'Submit to AI Triage'
             )}
           </Button>
        </div>

      </div>
    </div>
  );
};
