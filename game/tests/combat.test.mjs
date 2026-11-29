import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGHTERS, ARENA } from '../src/data.js';
import { Fighter, updateProjectiles } from '../src/fighter.js';

test('roster contains four distinct fighters with complete move sets', () => {
  assert.equal(FIGHTERS.length, 4);
  for (const fighter of FIGHTERS) {
    assert.ok(fighter.hp > 0);
    for (const move of ['light', 'heavy', 'special']) {
      assert.ok(fighter.moves[move], `${fighter.name} is missing ${move}`);
      assert.ok(fighter.moves[move].dmg > 0);
      assert.ok(fighter.moves[move].startup >= 0);
    }
  }
});

test('a clean light strike damages the opponent and builds meter', () => {
  const attacker = new Fighter(FIGHTERS[0], 500, 1);
  const defender = new Fighter(FIGHTERS[1], 620, -1);
  const events = [];
  attacker.startAttack('light', events);
  attacker.update(0.11, {}, defender, events, []);
  assert.equal(defender.hp, defender.maxHp - FIGHTERS[0].moves.light.dmg);
  assert.ok(attacker.meter > 0);
  assert.ok(events.some((event) => event.type === 'hit'));
});

test('grounded guard reduces damage to chip and grants defensive meter', () => {
  const defender = new Fighter(FIGHTERS[1], 600, -1);
  defender.state = 'block';
  const events = [];
  defender.takeHit({ dmg: 10, push: 100 }, 500, events);
  assert.equal(defender.hp, defender.maxHp - 1);
  assert.equal(defender.state, 'block');
  assert.equal(defender.meter, 4);
  assert.ok(events.some((event) => event.type === 'block'));
});

test('special projectile spawns once during its active window and costs meter', () => {
  const caster = new Fighter(FIGHTERS[1], 300, 1);
  const target = new Fighter(FIGHTERS[0], 1000, -1);
  caster.meter = 50;
  const events = [], projectiles = [];
  assert.equal(caster.startAttack('special', events), true);
  assert.equal(caster.meter, 0);
  caster.update(0.15, {}, target, events, projectiles);
  assert.equal(projectiles.length, 1);
  assert.equal(projectiles[0].owner, caster);
  assert.ok(projectiles[0].vx > 0);
  assert.ok(ARENA.maxX > ARENA.minX);
});

test('opposing projectiles clash and are removed', () => {
  const a = new Fighter(FIGHTERS[0], 300, 1);
  const b = new Fighter(FIGHTERS[1], 900, -1);
  const projectiles = [
    { x: 500, y: 400, vx: 0, r: 12, owner: a, kind: 'projectile', dead: false },
    { x: 510, y: 400, vx: 0, r: 12, owner: b, kind: 'projectile', dead: false },
  ];
  const events = [];
  const remaining = updateProjectiles(0, projectiles, [a, b], events);
  assert.equal(remaining.length, 0);
  assert.ok(events.some((event) => event.type === 'clash'));
});
