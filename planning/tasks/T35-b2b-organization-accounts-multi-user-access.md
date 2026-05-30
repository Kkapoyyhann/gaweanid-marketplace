# T35: B2B Organization Accounts & Multi-User Access


Penanggung Jawab:  
Backend Dev B (Jobs + Matching)

**Mengapa task ini penting:** Akun B2B memungkinkan perusahaan mengelola banyak user (HR, manager, admin) dalam satu organisasi. Ini buka pasar baru.

Diagram:  
![Diagram untuk T35][image39]  
Apa yang harus dilakukan:

* Create Supabase migration for B2B tables: \`\`sql -- Organizations CREATE TABLE organizations ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name TEXT NOT NULL, business_type TEXT NOT NULL, -- 'cleaning_service', 'construction', 'maintenance', 'catering', 'other' address TEXT, logo_url TEXT, owner_id UUID REFERENCES profiles(id) NOT NULL, subscription_plan TEXT DEFAULT 'free', -- 'free', 'basic', 'premium' max_workers INTEGER DEFAULT 10, created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now() ); -- Organization Members CREATE TABLE org_members ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), org_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL, user_id UUID REFERENCES profiles(id) NOT NULL, role TEXT NOT NULL DEFAULT 'viewer', -- 'owner', 'admin', 'manager', 'viewer' invited_at TIMESTAMPTZ DEFAULT now(), joined_at TIMESTAMPTZ, UNIQUE(org_id, user_id) ); -- Add org_id to jobs for B2B job posting ALTER TABLE jobs ADD COLUMN org_id UUID REFERENCES organizations(id); \`\`  
* Write RLS policies:  
* organizations: owner can CRUD, members can SELECT  
* org_members: org owner/admin can manage, members can SELECT own row  
* jobs with org_id: org members (admin/manager) can create jobs for org  
* Create API routes in apps/web/app/api/organizations/:  
* POST /api/organizations — create organization (any authenticated user)  
* GET /api/organizations — list user's organizations  
* GET /api/organizations/\[id\] — get org detail (members only)  
* PUT /api/organizations/\[id\] — update org (owner/admin)  
* DELETE /api/organizations/\[id\] — delete org (owner only)  
* Create member management routes in apps/web/app/api/organizations/\[id\]/members/:  
* POST .../members — invite member by email (owner/admin)  
* GET .../members — list org members  
* PUT .../members/\[memberId\] — update member role (owner/admin)  
* DELETE .../members/\[memberId\] — remove member (owner/admin, cannot remove owner)  
* Create org job posting route:  
* POST /api/organizations/\[id\]/jobs — create job under org (admin/manager)  
* GET /api/organizations/\[id\]/jobs — list org's jobs with filters  
* Add Zod schemas in packages/types/src/organization.ts:  
* OrganizationSchema, CreateOrganizationSchema, UpdateOrganizationSchema  
* OrgMemberSchema, InviteMemberSchema, UpdateMemberRoleSchema  
* OrgRoleEnum \= z.enum(\['owner', 'admin', 'manager', 'viewer'\])  
* Add helper requireOrgRole(orgId, userId, minimumRole) in packages/db/src/org-auth.ts  
* Role hierarchy: owner \> admin \> manager \> viewer  
* Returns org member record or throws 403

Yang TIDAK boleh dilakukan:  
⚠️ Penting\! Jangan lakukan hal-hal berikut:

* Do NOT implement subscription billing or payment for plans  
* Do NOT add org-level payment/escrow — B2B payment uses same escrow from T27  
* Do NOT create separate org dashboard app — everything in apps/web under /organisasi route group  
* Do NOT implement org invitation email sending — just create the member record (email invite in future)

Dependensi:  
Depends On: T34  
Blocks: T40, T41  
Referensi:  
Kriteria Penerimaan:  
Skenario QA:  
🧪 Gunakan skenario ini untuk mengecek apakah pekerjaanmu sudah benar:  
Pesan Commit:  
feat(b2b): add organization accounts with multi-user access and role-based control
