ALTER TABLE resources ADD COLUMN icon_url TEXT;
--> statement-breakpoint
ALTER TABLE resources ADD COLUMN source_url TEXT;
--> statement-breakpoint
ALTER TABLE resources ADD COLUMN issues_url TEXT;
--> statement-breakpoint
ALTER TABLE resources ADD COLUMN wiki_url TEXT;
--> statement-breakpoint
ALTER TABLE resources ADD COLUMN discord_url TEXT;
--> statement-breakpoint
ALTER TABLE resources ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
CREATE TABLE resource_tags(resource_id TEXT NOT NULL,game_id TEXT NOT NULL,tag TEXT NOT NULL CHECK(length(tag) BETWEEN 1 AND 40),PRIMARY KEY(resource_id,tag),FOREIGN KEY(resource_id,game_id) REFERENCES resources(id,game_id) ON DELETE CASCADE);
--> statement-breakpoint
CREATE TABLE document_nodes(
 id TEXT PRIMARY KEY,resource_id TEXT NOT NULL,game_id TEXT NOT NULL,node_type TEXT NOT NULL CHECK(node_type IN('fixed','regular','folder')),
 slug TEXT NOT NULL,title TEXT NOT NULL,parent_folder_id TEXT,position INTEGER NOT NULL DEFAULT 0 CHECK(position>=0),
 content TEXT NOT NULL DEFAULT '',content_html TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN('draft','published','archived')),
 author_id TEXT NOT NULL,last_editor_id TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),created_at TEXT NOT NULL,updated_at TEXT NOT NULL,published_at TEXT,
 UNIQUE(id,resource_id,game_id),FOREIGN KEY(resource_id,game_id) REFERENCES resources(id,game_id) ON DELETE CASCADE,
 FOREIGN KEY(parent_folder_id,resource_id,game_id) REFERENCES document_nodes(id,resource_id,game_id) ON DELETE CASCADE,
 CHECK(node_type<>'fixed' OR(parent_folder_id IS NULL AND slug IN('overview','changelog','api_reference','faq'))),
 CHECK(node_type='fixed' OR parent_folder_id IS NOT NULL OR slug NOT IN('overview','changelog','api_reference','faq'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX document_sibling_slug ON document_nodes(resource_id,COALESCE(parent_folder_id,''),slug);
--> statement-breakpoint
CREATE TRIGGER document_parent_insert BEFORE INSERT ON document_nodes WHEN NEW.parent_folder_id IS NOT NULL BEGIN
 SELECT RAISE(ABORT,'invalid document parent') WHERE NOT EXISTS(SELECT 1 FROM document_nodes WHERE id=NEW.parent_folder_id AND resource_id=NEW.resource_id AND game_id=NEW.game_id AND node_type='folder');
 SELECT RAISE(ABORT,'document cycle or depth limit') WHERE EXISTS(WITH RECURSIVE ancestors(id,parent_folder_id,depth) AS(SELECT id,parent_folder_id,1 FROM document_nodes WHERE id=NEW.parent_folder_id UNION ALL SELECT n.id,n.parent_folder_id,a.depth+1 FROM document_nodes n JOIN ancestors a ON n.id=a.parent_folder_id WHERE a.depth<32) SELECT 1 FROM ancestors WHERE id=NEW.id OR depth>=32);
END;
--> statement-breakpoint
CREATE TRIGGER document_parent_update BEFORE UPDATE OF parent_folder_id,resource_id,game_id,node_type ON document_nodes BEGIN
 SELECT RAISE(ABORT,'document scope immutable') WHERE NEW.resource_id<>OLD.resource_id OR NEW.game_id<>OLD.game_id OR NEW.node_type<>OLD.node_type;
 SELECT RAISE(ABORT,'invalid document parent') WHERE NEW.parent_folder_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM document_nodes WHERE id=NEW.parent_folder_id AND resource_id=NEW.resource_id AND game_id=NEW.game_id AND node_type='folder');
 SELECT RAISE(ABORT,'document cycle or depth limit') WHERE EXISTS(WITH RECURSIVE ancestors(id,parent_folder_id,depth) AS(SELECT id,parent_folder_id,1 FROM document_nodes WHERE id=NEW.parent_folder_id UNION ALL SELECT n.id,n.parent_folder_id,a.depth+1 FROM document_nodes n JOIN ancestors a ON n.id=a.parent_folder_id WHERE a.depth<32) SELECT 1 FROM ancestors WHERE id=NEW.id OR depth>=32);
END;
--> statement-breakpoint
INSERT INTO document_nodes(id,resource_id,game_id,node_type,slug,title,content,content_html,status,author_id,last_editor_id,created_at,updated_at,published_at)
 SELECT lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-8'||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6))),r.id,r.game_id,'fixed','overview','Overview',json_object('type','doc','content',json_array(json_object('type','paragraph','content',json(CASE WHEN COALESCE(NULLIF(r.description,''),r.summary)='' THEN '[]' ELSE json_array(json_object('type','text','text',COALESCE(NULLIF(r.description,''),r.summary))) END)))), '<p>'||replace(replace(replace(COALESCE(NULLIF(r.description,''),r.summary),'&','&amp;'),'<','&lt;'),'>','&gt;')||'</p>','published',COALESCE(o.user_id,o.id),COALESCE(o.user_id,o.id),r.created_at,r.updated_at,r.created_at FROM resources r JOIN owners o ON o.id=r.owner_id;
