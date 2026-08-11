import { ConfirmDeleteDialog } from './confirm-delete-dialog';
import { useBlueprintStore } from '../../store/blueprint-store';
import { Input, Label, Textarea, Card, CardHeader, CardTitle, CardContent, Separator, Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@appsimple/ui';
import { Badge } from '@appsimple/ui';
import { Trash2, Box, Plus, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { generateId } from '../../utils/id-generator';
import { ID_PREFIXES } from '../../types/blueprint-v3';
import type { ObjectType, AttributeType, RelationshipType, ObjectAttribute, ObjectRelationship } from '../../types/blueprint-v3';

import { ReferencePicker } from './reference-picker';
import { MultiReferencePicker } from './multi-reference-picker';
import { useDataModels } from '../../../data-objects/api/data';

export function BusinessObjectEditor({ id }: { id: string }) {
  const store = useBlueprintStore();
  const { data: models } = useDataModels();
  const bo = store.blueprint?.business_objects.find(v => v.object_id === id);
  if (!bo) return <p className="p-8 text-center text-red-500">Business Object not found.</p>;

  const update = (field: string, value: any) => store.updateBusinessObject(id, { [field]: value });

  const addAttribute = () => {
    const newAttr: ObjectAttribute = { attribute_id: generateId(ID_PREFIXES.ATTRIBUTE), name: 'new_field', type: 'string', required: false, description: '' };
    update('attributes', [...bo.attributes, newAttr]);
  };

  const updateAttribute = (attrId: string, updates: Partial<ObjectAttribute>) => {
    update('attributes', bo.attributes.map(a => a.attribute_id === attrId ? { ...a, ...updates } : a));
  };

  const removeAttribute = (attrId: string) => update('attributes', bo.attributes.filter(a => a.attribute_id !== attrId));

  const addRelationship = () => {
    const newRel: ObjectRelationship = { relationship_id: generateId(ID_PREFIXES.RELATIONSHIP), relationship_type: 'references', target_object_ref: '', description: '' };
    update('relationships', [...bo.relationships, newRel]);
  };

  const updateRelationship = (relId: string, updates: Partial<ObjectRelationship>) => {
    update('relationships', bo.relationships.map(r => r.relationship_id === relId ? { ...r, ...updates } : r));
  };

  const removeRelationship = (relId: string) => update('relationships', bo.relationships.filter(r => r.relationship_id !== relId));

  const handleBindPlatformObject = (modelName: string) => {
    const model = models?.find((m: any) => m.name === modelName);
    if (!model) return;
    
    // Map fields
    const newAttributes: ObjectAttribute[] = model.fields.map((f: any) => ({
      attribute_id: generateId(ID_PREFIXES.ATTRIBUTE),
      name: f.name,
      type: (f.type === 'String' ? 'string' : f.type === 'Int' || f.type === 'Float' ? 'number' : f.type === 'Boolean' ? 'boolean' : f.type === 'DateTime' ? 'datetime' : 'string') as AttributeType,
      required: f.isRequired,
      description: 'Platform field',
      is_platform_field: true
    }));

    update('name', model.name);
    update('is_existing', true);
    update('platform_model_ref', model.name);
    update('is_dto', false);
    update('attributes', [...bo.attributes.filter(a => !a.is_platform_field), ...newAttributes]);
  };

  const objectTypes: ObjectType[] = ['Master', 'Transactional', 'Reference', 'Analytical'];
  const attrTypes: AttributeType[] = ['string', 'number', 'boolean', 'date', 'datetime', 'currency', 'enum', 'object', 'array'];
  const relTypes: RelationshipType[] = ['belongs_to', 'has_many', 'generates', 'references', 'updates'];

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 pb-12">
      <div className="flex justify-between items-start">
        <div>
          <Badge className="bg-blue-500 mb-2">Business Object</Badge>
          <Input 
            value={bo.name} 
            onChange={e => update('name', e.target.value)} 
            className="h-auto py-1 text-2xl font-bold font-mono tracking-tight bg-transparent border-0 border-b border-dashed border-muted-foreground/40 hover:border-blue-500/50 focus-visible:ring-0 focus-visible:border-blue-500 px-0 shadow-none rounded-none w-full min-w-[300px]" 
          />
          <p className="text-muted-foreground text-sm font-mono opacity-50 mt-1">{bo.object_id}</p>
        </div>
        <div className="flex items-center gap-2">
          {models && (
            <Select value={bo.platform_model_ref || ""} onValueChange={handleBindPlatformObject}>
              <SelectTrigger className="h-9 w-[180px] bg-indigo-50 border-indigo-200 text-indigo-700">
                <SelectValue placeholder="Bind to Platform..." />
              </SelectTrigger>
              <SelectContent>
                {models.filter((m: any) => m.taxonomyCategory === 'FOUNDATION' || m.isFoundation || m.taxonomyCategory === 'BUSINESS').map((m: any) => (
                  <SelectItem key={m.name} value={m.name}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs text-blue-500 border-blue-500/30 hover:bg-blue-500/10" asChild>
            <Link to="/admin/design-time/flow-modeler?canvas=entity-relationship"><ExternalLink className="w-3.5 h-3.5" /> View in ER Graph</Link>
          </Button>
          <ConfirmDeleteDialog onConfirm={() => store.deleteBusinessObject(id)}><Button variant="destructive" size="icon"  className="shrink-0 h-9 w-9"><Trash2 className="w-4 h-4" /></Button></ConfirmDeleteDialog>
        </div>
      </div>
      <Separator />

      {/* Core Definition */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg flex items-center gap-2"><Box className="w-5 h-5 text-blue-500" /> Core Definition</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2"><Label>Description</Label><Textarea value={bo.description} onChange={e => update('description', e.target.value)} className="min-h-[80px] resize-none" placeholder="Canonical business entity..." /></div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Object Type</Label>
                <Select value={bo.object_type} onValueChange={(val: ObjectType) => update('object_type', val)}>
                  <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                  <SelectContent>{objectTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>System of Record</Label><Input value={bo.system_of_record} onChange={e => update('system_of_record', e.target.value)} className="h-10" placeholder="e.g. Platform CRM" /></div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Primary User Groups</Label>
              <MultiReferencePicker entityType="user_groups" values={bo.primary_user_groups} onChange={v => update('primary_user_groups', v)} addLabel="Add User Group" />
            </div>
            <div className="space-y-2">
              <Label>Deployment Target</Label>
              <div className="flex items-center gap-2 mt-2 text-sm">
                <input 
                  type="checkbox" 
                  checked={bo.is_dto !== false} 
                  onChange={e => update('is_dto', e.target.checked)}
                  disabled={bo.is_existing}
                  className="rounded border-muted-foreground"
                />
                <span className="text-muted-foreground">{bo.is_existing ? "Platform Core Object (Read-Only Target)" : "Is App DTO (Custom Namespace)"}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attributes */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">Attributes</CardTitle>
          <Button variant="outline" size="sm" onClick={addAttribute} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Attribute</Button>
        </CardHeader>
        <CardContent>
          {bo.attributes.length === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No attributes defined.</p></div>
          ) : (
            <div className="space-y-3">
              {bo.attributes.map(attr => (
                <div key={attr.attribute_id} className={`grid grid-cols-12 gap-2 items-center p-3 rounded-lg border group ${attr.is_platform_field ? 'bg-indigo-50/30 border-indigo-100 opacity-80' : 'bg-muted/5'}`}>
                  <div className="col-span-1 text-xs font-mono text-muted-foreground opacity-50 pr-2 truncate">
                    {attr.is_platform_field ? <Badge variant="outline" className="text-[9px] px-1 h-4 bg-indigo-100 text-indigo-700 border-indigo-200">CORE</Badge> : attr.attribute_id.split('-').pop()}
                  </div>
                  <div className="col-span-3"><Input disabled={attr.is_platform_field} value={attr.name} onChange={e => updateAttribute(attr.attribute_id, { name: e.target.value })} placeholder="field_name" className="h-8 text-sm font-mono shadow-none" /></div>
                  <div className="col-span-2">
                    <Select disabled={attr.is_platform_field} value={attr.type} onValueChange={(val: AttributeType) => updateAttribute(attr.attribute_id, { type: val })}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{attrTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-4"><Input disabled={attr.is_platform_field} value={attr.description} onChange={e => updateAttribute(attr.attribute_id, { description: e.target.value })} placeholder="Description..." className="h-8 text-xs shadow-none" /></div>
                  <div className="col-span-1 flex items-center justify-center">
                    <label className="text-xs flex items-center gap-1 cursor-pointer"><input disabled={attr.is_platform_field} type="checkbox" checked={attr.required} onChange={e => updateAttribute(attr.attribute_id, { required: e.target.checked })} className="rounded border-muted-foreground" /> Req</label>
                  </div>
                  <div className="col-span-1 flex justify-end">
                    {!attr.is_platform_field && <ConfirmDeleteDialog onConfirm={() => removeAttribute(attr.attribute_id)}><Button variant="ghost" size="icon"  className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Relationships */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader className="flex flex-row justify-between items-center pb-2 border-b mb-6 border-muted/50">
          <CardTitle className="text-lg">Relationships</CardTitle>
          <Button variant="outline" size="sm" onClick={addRelationship} className="h-8 gap-1"><Plus className="w-3.5 h-3.5" /> Add Relationship</Button>
        </CardHeader>
        <CardContent>
          {bo.relationships.length === 0 ? (
            <div className="text-center py-6 border-dashed border-2 rounded-lg bg-muted/10 opacity-70"><p className="text-muted-foreground font-mono text-sm">No relationships defined.</p></div>
          ) : (
            <div className="space-y-3">
              {bo.relationships.map(rel => (
                <div key={rel.relationship_id} className="grid grid-cols-12 gap-2 items-center bg-muted/5 p-3 rounded-lg border group">
                  <div className="col-span-3">
                    <Select value={rel.relationship_type} onValueChange={(val: RelationshipType) => updateRelationship(rel.relationship_id, { relationship_type: val })}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{relTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-3"><ReferencePicker entityType="business_objects" value={rel.target_object_ref} onChange={v => updateRelationship(rel.relationship_id, { target_object_ref: v })} placeholder="Target Object" className="h-8 text-xs font-normal" /></div>
                  <div className="col-span-5"><Input value={rel.description} onChange={e => updateRelationship(rel.relationship_id, { description: e.target.value })} placeholder="Relationship meaning..." className="h-8 text-xs shadow-none" /></div>
                  <div className="col-span-1 flex justify-end">
                    <ConfirmDeleteDialog onConfirm={() => removeRelationship(rel.relationship_id)}><Button variant="ghost" size="icon"  className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button></ConfirmDeleteDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* References */}
      <Card className="shadow-none border-muted/50 border bg-background">
        <CardHeader><CardTitle className="text-lg">Cross-References</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-6">
          <div className="space-y-2"><Label>State Model Ref</Label><ReferencePicker entityType="state_models" value={bo.state_model_ref} onChange={v => update('state_model_ref', v)} placeholder="Select State Model..." /></div>
          <div className="space-y-2"><Label>Flow Item Refs</Label><MultiReferencePicker entityType="flow_items" values={bo.flow_item_refs} onChange={v => update('flow_item_refs', v)} addLabel="Add Flow Item Ref" /></div>
        </CardContent>
      </Card>
    </div>
  );
}
