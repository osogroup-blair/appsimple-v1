import { Box, Plus, Folder, FileJson, Search, Trash2 } from "lucide-react";
import { Button, Input, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@appsimple/ui";
import { useStudioStore } from "../store/studio-store";
import { useEffect, useState } from "react";

export function StudioCollectionsSidebar() {
  const store = useStudioStore();
  const [isNewCollectionOpen, setIsNewCollectionOpen] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  
  const [collectionToDelete, setCollectionToDelete] = useState<string | null>(null);
  const [requestToDelete, setRequestToDelete] = useState<string | null>(null);

  useEffect(() => {
    store.fetchCollections();
  }, []);
  return (
    <div className="w-64 border-r bg-card flex flex-col shrink-0 h-full shadow-sm z-20">
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="font-bold tracking-tight text-sm uppercase text-muted-foreground flex items-center gap-2">
          <Box className="w-4 h-4" /> Collections
        </h2>
        <div className="flex items-center gap-1">
          <Dialog open={isNewCollectionOpen} onOpenChange={setIsNewCollectionOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted text-muted-foreground" title="New Collection">
                <Plus className="w-4 h-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Collection</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <Input value={newCollectionName} onChange={e => setNewCollectionName(e.target.value)} placeholder="Collection Name" />
                <Button className="w-full" onClick={() => {
                  if (newCollectionName) {
                    store.createCollection(newCollectionName);
                    setIsNewCollectionOpen(false);
                    setNewCollectionName("");
                  }
                }}>Create</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      
      <div className="p-3 border-b bg-muted/10">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
          <Input placeholder="Filter requests..." className="h-8 pl-8 text-xs bg-background shadow-inner" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {store.isLoadingCollections ? (
          <div className="p-4 text-center text-xs text-muted-foreground animate-pulse">Syncing Library...</div>
        ) : store.collections.length === 0 ? (
          <div className="p-4 text-center text-xs text-muted-foreground border-dashed border-2 m-2 rounded-xl">
            No active collections structured.
          </div>
        ) : (
          store.collections.map(collection => (
            <div key={collection.id} className="rounded-md border bg-muted/10 overflow-hidden relative group/collection">
              <button className="flex items-center w-full gap-2 p-2 text-sm font-semibold hover:bg-muted/50 transition-colors text-foreground">
                <Folder className="w-4 h-4 fill-primary/20 text-primary" />
                <span className="flex-1 text-left truncate">{collection.name}</span>
                <Trash2 
                  className="w-3.5 h-3.5 opacity-0 group-hover/collection:opacity-100 transition-opacity text-destructive absolute right-2 hover:fill-destructive/20 hidden group-hover/collection:block bg-background/80"
                  onClick={(e) => {
                     e.stopPropagation();
                     setCollectionToDelete(collection.id);
                  }}
                 />
              </button>
              <div className="pl-6 border-l ml-3 my-1 space-y-1">
                {collection.requests.length === 0 && (
                   <div className="text-[10px] text-muted-foreground italic px-2">Empty Folders</div>
                )}
                {collection.requests.map(req => (
                  <button 
                    key={req.id} 
                    onClick={() => store.loadRequest(req)}
                    className={`flex items-center w-full gap-2 p-1.5 text-xs rounded transition-colors group font-medium ${store.activeRequestId === req.id ? 'bg-accent/50 text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'}`}
                  >
                    <span className={`font-mono font-bold text-[10px] w-10 text-left ${req.method === 'GET' ? 'text-blue-500' : req.method === 'POST' ? 'text-green-500' : req.method === 'DELETE' ? 'text-red-500' : 'text-orange-500'}`}>{req.method}</span>
                    <span className="truncate flex-1 text-left">{req.name}</span>
                    <Trash2 
                      className="w-3.5 h-3.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:fill-destructive/20 hidden group-hover:block" 
                      onClick={(e) => {
                         e.stopPropagation();
                         setRequestToDelete(req.id);
                      }}
                    />
                    <FileJson className={`w-3 h-3 transition-opacity ${store.activeRequestId === req.id ? 'text-primary opacity-100' : 'opacity-100 group-hover:hidden'}`} />
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog open={!!collectionToDelete} onOpenChange={(open) => !open && setCollectionToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Collection</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4 text-sm">
            <p className="text-muted-foreground">Are you sure you want to completely delete this collection? All requests inside will be permanently lost.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCollectionToDelete(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => {
                if (collectionToDelete) store.deleteCollection(collectionToDelete);
                setCollectionToDelete(null);
              }}>Confirm Delete</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!requestToDelete} onOpenChange={(open) => !open && setRequestToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4 text-sm">
            <p className="text-muted-foreground">Are you sure you want to delete this Request from the collection?</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRequestToDelete(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => {
                if (requestToDelete) store.deleteRequest(requestToDelete);
                setRequestToDelete(null);
              }}>Confirm Delete</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
