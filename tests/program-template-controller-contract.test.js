const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = p => fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('template validation is POST and not public',()=>{
 const routes=read('appinfo/routes.php');
 const controller=read('lib/Controller/PlanController.php');
 assert.match(routes,/plan#validateTemplate.*verb'=>'POST'/);
 const method=controller.split('public function validateTemplate')[1].split('public function duplicate')[0];
 assert.match(method,/ProgramTemplateDraft::normalize/);
 assert.match(method,/exercises->list\(\$this->uid\(\)\)/);
 assert.match(method,/\['editable'\]===true/);
 assert.match(method,/!isset\(\$owned\[\$id\]\)/);
 assert.doesNotMatch(method,/PublicPage|NoCSRFRequired/);
});
