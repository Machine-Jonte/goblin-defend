const assert = require("node:assert/strict");
(async () => {
  const {DirtyRegions} = await import("../src/render/dirty-regions.js");
  const {Scene, PerspectiveCamera, Mesh, BoxGeometry, MeshStandardMaterial, InstancedMesh, Matrix4} =
    await import("../src/vendor/three/three.module.js");
  const scene = new Scene(), camera = new PerspectiveCamera(45, 1, .1, 100);
  camera.position.set(0, 12, 15); camera.lookAt(0,0,0);
  const staticMesh = new Mesh(new BoxGeometry(1,1,1), new MeshStandardMaterial());
  const actor = new Mesh(new BoxGeometry(1,1,1), new MeshStandardMaterial());
  scene.add(staticMesh, actor);
  const objects = new Map([[staticMesh.uuid,staticMesh],[actor.uuid,actor]]);
  const dynamic = new Set([actor.uuid]), cache = new DirtyRegions();
  const area = rectangles => rectangles.reduce((sum,r) => sum + r.width*r.height,0);
  assert.equal(area(cache.regions(scene,camera,objects,dynamic,600,600)),360000);
  assert(area(cache.regions(scene,camera,objects,dynamic,600,600)) < 360000);
  const retired = new Mesh(new BoxGeometry(),new MeshStandardMaterial());
  retired.visible = false;
  scene.add(retired);
  objects.set(retired.uuid,retired);
  assert(area(cache.regions(scene,camera,objects,dynamic,600,600)) < 360000,
    "An invisible retired actor cannot invalidate stationary scenery");
  retired.visible = true;
  assert.equal(area(cache.regions(scene,camera,objects,dynamic,600,600)),360000,
    "A newly visible stationary surface must invalidate the cache");
  retired.visible = false;
  cache.regions(scene,camera,objects,dynamic,600,600);
  staticMesh.geometry.attributes.position.needsUpdate = true;
  assert(area(cache.regions(scene,camera,objects,dynamic,600,600)) < 360000,
    "Serialization version changes cannot invalidate identical scenery");
  actor.position.x = 2;
  assert(area(cache.regions(scene,camera,objects,dynamic,600,600)) > 0,
    "Both previous and current creature positions repaint");
  staticMesh.position.x = 1;
  assert.equal(area(cache.regions(scene,camera,objects,dynamic,600,600)),360000);
  camera.position.x = 1;
  assert.equal(area(cache.regions(scene,camera,objects,dynamic,600,600)),360000);
  assert.equal(area(cache.regions(scene,camera,objects,dynamic,800,600)),480000);
  actor.castShadow = true;
  const shadows = new DirtyRegions();
  shadows.regions(scene,camera,objects,dynamic,600,600,false);
  assert(area(shadows.regions(scene,camera,objects,dynamic,600,600,false))>0);
  assert(area(shadows.regions(scene,camera,objects,dynamic,600,600,false))>0,
    "Unchanged tower shadows must survive every restoration of the stationary background");
  const instances = new InstancedMesh(new BoxGeometry(),new MeshStandardMaterial(),2);
  instances.castShadow = true;
  instances.setMatrixAt(0,new Matrix4().makeTranslation(-5,0,0));
  instances.setMatrixAt(1,new Matrix4().makeTranslation(5,0,0));
  scene.add(instances);
  const instanceObjects = new Map([[instances.uuid,instances]]);
  const instanceRegions = new DirtyRegions();
  instanceRegions.regions(scene,camera,instanceObjects,new Set([instances.uuid]),600,600,false);
  const exact = instanceRegions.regions(scene,camera,instanceObjects,new Set([instances.uuid]),600,600,false);
  assert(!exact.some(p => p.x < 300 && p.x + p.width > 300),
    "Separated instances never repaint the empty space between their shadows");
  console.log("PASS: exact unchanged-buffer reuse, actor motion, scenery/camera invalidation and resize.");
})().catch(error => {console.error(error); process.exitCode=1;});
