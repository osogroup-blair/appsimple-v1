---
description: How to implement Tenant-Centric database models and isolation
---

# Tenant-Centric Data Architecture

## General Guidelines
This project uses a Tenant-Centric Data Architecture to isolate data boundaries within a shared PostgreSQL database. If you are creating a new database model that acts as a "Spoke Object", CRM entity, or general business data record, it MUST be isolated by Tenant.

## Core Rules for Creating Models

1. **Always Include `tenantId`**:
   Any new business model must include an optional `tenantId` column and a relation to the `Tenant` model.
   ```prisma
   model MyNewModel {
     id        String   @id @default(uuid())
     name      String
     createdAt DateTime @default(now())
     updatedAt DateTime @updatedAt
     
     // Required Isolation Fields
     tenantId  String?
     tenant    Tenant?  @relation(fields: [tenantId], references: [id])
     
     @@index([tenantId])
   }
   ```

2. **Update the `Tenant` Model Back-Relation**:
   Prisma requires two-way relations. Always remember to add the array back-relation to the `Tenant` model in `schema.prisma`:
   ```prisma
   model Tenant {
     // ...
     myNewModels MyNewModel[]
   }
   ```

3. **No Controller Filtering Required (Mostly)**:
   The API Gateway's dynamic data endpoints (`/api/admin/data/:model`) will automatically detect the presence of `tenantId` in the Prisma DMMF schema and auto-inject the `req.tenantScope(model)` wrapper. You do **not** need to manually add `where: { tenantId }` in the dynamic CRUD controllers.

4. **Super Admin Awareness**:
   "Super Admin" users have `tenantId: null` (tenantless) or are assigned to the "Platform" tenant. If a user's JWT has no `tenantId`, `req.tenantScope` returns `{}` (open query).

5. **AI Tool Isolation**:
   The `manage_platform_record` tool handles tenant filtering automatically using the exact same logic. By adding `tenantId` to your Prisma model, the AI is immediately sandboxed to the active user's tenant for that data type.

6. **Blueprint Isolation**:
   Blueprints are strictly for **Spoke Apps**. The Admin Hub (`admin-app`) is a separate control plane and will entirely bypass blueprint filtering logic. The Hub continues to show native raw models just as it does today. Do NOT apply blueprint filtering or namespacing logic to the Admin Hub.
