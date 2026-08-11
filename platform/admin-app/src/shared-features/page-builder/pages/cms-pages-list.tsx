import { useState, useMemo } from "react";
import { Plus, Trash2, Edit2, LayoutTemplate, Code2, Lock, Globe } from "lucide-react";
import { Link } from "react-router-dom";
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Badge,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox
} from "@appsimple/ui";
import { toast } from "sonner";
import { useModelData, useCreateRecord, useDeleteRecord, useUpdateRecord } from "../api/data";
import { NATIVE_PAGE_REGISTRY, type RegisteredPage, mergePageRegistries } from "../config/page-registry";

export function CmsPagesList() {
  const { data: pages, isLoading } = useModelData("page");
  const createPage = useCreateRecord("page");
  const updatePage = useUpdateRecord("page");
  const deletePage = useDeleteRecord("page");

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<any>(null);
  const [selectedPages, setSelectedPages] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<"all" | "cms" | "native">("all");

  // Merge native + CMS pages into unified list
  const allPages = useMemo(() => mergePageRegistries(pages), [pages]);
  const filteredPages = useMemo(() => {
    if (filter === "all") return allPages;
    return allPages.filter(p => p.source === filter);
  }, [allPages, filter]);
  
  const nativeCount = NATIVE_PAGE_REGISTRY.length;
  const cmsCount = pages?.length || 0;
  
  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    status: "DRAFT",
    component: "standard",
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked && pages) {
      setSelectedPages(new Set(pages.map((p: any) => p.id)));
    } else {
      setSelectedPages(new Set());
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    const next = new Set(selectedPages);
    if (checked) next.add(id);
    else next.delete(id);
    setSelectedPages(next);
  };

  const handleBulkPublish = async () => {
    try {
      await Promise.all(Array.from(selectedPages).map(id => updatePage.mutateAsync({ id, data: { status: "LIVE" } })));
      toast.success(`Published ${selectedPages.size} pages.`);
      setSelectedPages(new Set());
    } catch(e:any) { toast.error("Bulk publish failed."); }
  };

  const handleBulkDraft = async () => {
    try {
      await Promise.all(Array.from(selectedPages).map(id => updatePage.mutateAsync({ id, data: { status: "DRAFT" } })));
      toast.success(`Drafted ${selectedPages.size} pages.`);
      setSelectedPages(new Set());
    } catch(e:any) { toast.error("Bulk draft failed."); }
  };

  const handleBulkDelete = async () => {
    if(!confirm(`Delete ${selectedPages.size} pages?`)) return;
    try {
      await Promise.all(Array.from(selectedPages).map(id => deletePage.mutateAsync(id)));
      toast.success(`Deleted ${selectedPages.size} pages.`);
      setSelectedPages(new Set());
    } catch(e:any) { toast.error("Bulk delete failed."); }
  };

  const handleOpenCreate = () => {
    setEditingPage(null);
    setFormData({ title: "", slug: "", status: "DRAFT", component: "standard" });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (page: any) => {
    setEditingPage(page);
    setFormData({
      title: page.title,
      slug: page.slug,
      status: page.status || "DRAFT",
      component: page.component || "standard"
    });
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.title || !formData.slug) {
      toast.error("Title and slug are required.");
      return;
    }
    
    try {
      if (editingPage) {
        await updatePage.mutateAsync({ id: editingPage.id, data: formData });
        toast.success("Page updated successfully.");
      } else {
        await createPage.mutateAsync(formData);
        toast.success("Page created successfully.");
      }
      setIsDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to save page.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this page?")) return;
    try {
      await deletePage.mutateAsync(id);
      toast.success("Page deleted.");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete page.");
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto h-full flex flex-col" data-testid="page-cms-list" data-state={isLoading ? "loading" : "ready"}>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pages</h1>
          <p className="text-muted-foreground mt-1">All frontend pages — CMS-managed and native React components.</p>
        </div>
        <div className="flex items-center gap-2">
          {selectedPages.size > 0 && (
            <div className="flex items-center gap-2 mr-4 bg-muted/50 p-1.5 rounded-md border">
              <span className="text-sm font-medium text-muted-foreground px-2">{selectedPages.size} selected</span>
              <Button onClick={handleBulkPublish} variant="secondary" size="sm" className="h-8 bg-green-500/10 text-green-700 hover:bg-green-500/20">Set Live</Button>
              <Button onClick={handleBulkDraft} variant="secondary" size="sm" className="h-8">Set Draft</Button>
              <Button onClick={handleBulkDelete} variant="destructive" size="sm" className="h-8">Delete Selected</Button>
            </div>
          )}
          <Button onClick={handleOpenCreate} className="gap-2" data-testid="btn-create-page">
            <Plus className="w-4 h-4" />
            Create Page
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 bg-muted/50 p-1 rounded-lg w-fit">
        <button
          onClick={() => setFilter("all")}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
            filter === "all" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          All <span className="ml-1 text-xs opacity-60">{nativeCount + cmsCount}</span>
        </button>
        <button
          onClick={() => setFilter("native")}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
            filter === "native" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Lock className="w-3 h-3" /> Native <span className="ml-0.5 text-xs opacity-60">{nativeCount}</span>
        </button>
        <button
          onClick={() => setFilter("cms")}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
            filter === "cms" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Globe className="w-3 h-3" /> CMS <span className="ml-0.5 text-xs opacity-60">{cmsCount}</span>
        </button>
      </div>

      <div className="border rounded-xl bg-card overflow-hidden flex-1 flex flex-col">
        {isLoading ? (
          <div className="p-8 text-center text-muted-foreground animate-pulse">Loading pages...</div>
        ) : filteredPages.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center h-full">
            <h3 className="text-lg font-medium">No pages found</h3>
            <p className="text-muted-foreground mt-1 mb-4">
              {filter === "cms" ? 'Click "Create Page" to add your first CMS page.' : 'No pages match the current filter.'}
            </p>
            {filter === "cms" && <Button onClick={handleOpenCreate} variant="outline">Create Initial Page</Button>}
          </div>
        ) : (
          <div className="overflow-auto flex-1">
            <Table>
              <TableHeader className="bg-muted/50 sticky top-0">
                <TableRow>
                  <TableHead className="w-[40px] text-center">
                    <Checkbox 
                      checked={filteredPages.filter(p => p.source === 'cms').length > 0 && selectedPages.size === filteredPages.filter(p => p.source === 'cms').length} 
                      onCheckedChange={handleSelectAll} 
                    />
                  </TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPages.map((page: RegisteredPage) => (
                  <TableRow key={page.id} className={selectedPages.has(page.id) ? "bg-muted/30" : ""} data-testid={`row-page-${page.id}`}>
                    <TableCell className="text-center">
                      {page.source === 'cms' ? (
                        <Checkbox 
                          checked={selectedPages.has(page.id)}
                          onCheckedChange={(checked) => handleSelectOne(page.id, !!checked)}
                        />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-muted-foreground/40 mx-auto" />
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {page.title}
                        {page.module && (
                          <span className="text-[10px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded uppercase">
                            {page.module}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{page.slug}</TableCell>
                    <TableCell>
                      {page.source === 'native' ? (
                        <Badge variant="secondary" className="gap-1">
                          <Lock className="w-3 h-3" /> Native
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1">
                          <Globe className="w-3 h-3" /> CMS
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={page.status === "LIVE" ? "default" : page.status === "REVIEW" ? "secondary" : "outline"}>
                        {page.status || "DRAFT"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right flex items-center justify-end gap-1">
                      {page.source === 'cms' && (
                        <>
                          {page.component === "advanced" ? (
                            <Link to={`/admin/site-structure/pages/${page.id}/advanced`}>
                              <Button variant="outline" size="sm" className="h-8 gap-1.5 px-2 mr-2 border-emerald-500/20 text-emerald-600 hover:bg-emerald-50" title="Advanced IDE">
                                <Code2 className="w-3.5 h-3.5" />
                                <span className="sr-only xl:not-sr-only xl:inline">Advanced IDE</span>
                              </Button>
                            </Link>
                          ) : (
                            <Link to={`/admin/site-structure/pages/${page.id}`}>
                              <Button variant="outline" size="sm" className="h-8 gap-1.5 px-2 mr-2 border-primary/20 text-primary">
                                <LayoutTemplate className="w-3.5 h-3.5" />
                                <span className="sr-only lg:not-sr-only lg:inline">Block Builder</span>
                              </Button>
                            </Link>
                          )}
                          <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(page)} title="Edit Page Properties" data-testid={`btn-edit-page-${page.id}`}>
                            <Edit2 className="w-4 h-4 text-muted-foreground" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(page.id)} title="Delete Page" data-testid={`btn-delete-page-${page.id}`}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </>
                      )}
                      {page.source === 'native' && (
                        <span className="text-xs text-muted-foreground italic">Read-only</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingPage ? "Edit Page" : "Create New Page"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="title">Page Title</Label>
              <Input
                id="title"
                data-testid="input-page-title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. About Us"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="slug">URL Slug</Label>
              <Input
                id="slug"
                data-testid="input-page-slug"
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                placeholder="e.g. /about"
              />
            </div>
            <div className="grid gap-2">
              <Label>Builder Framework</Label>
              <Select
                value={formData.component}
                onValueChange={(val) => setFormData({ ...formData, component: val })}
                disabled={!!editingPage} // Lock framework mapping after initial creation
              >
                <SelectTrigger data-testid="select-page-component">
                  <SelectValue placeholder="Select builder type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Component Block Builder</SelectItem>
                  <SelectItem value="advanced">Advanced Agent IDE payload</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Page Status</Label>
              <Select 
                value={formData.status} 
                onValueChange={(val) => setFormData({ ...formData, status: val })}
              >
                <SelectTrigger id="status" data-testid="select-page-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="REVIEW">In Review</SelectItem>
                  <SelectItem value="LIVE">Live Published</SelectItem>
                  <SelectItem value="ARCHIVED">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createPage.isPending || updatePage.isPending} data-testid="btn-save-page">
              {editingPage ? "Save Changes" : "Create Page"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
