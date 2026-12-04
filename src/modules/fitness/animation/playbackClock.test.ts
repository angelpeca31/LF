import {describe,it,expect} from 'vitest';
import {advanceProgress} from './playbackClock';
import {AnimationProbe} from './AnimationProbe';
import {motionPhase,sessionMotions,sessionPose,peakProgress} from './sessionMotions';
import {bindExerciseAvatar} from './nativePoseRenderer';
describe('Reloj e interpolación independientes del refresco',()=>{
 it('produce la misma fase a 30, 60 y 120 Hz',()=>{for(const m of sessionMotions){const phases=[30,60,120].map(hz=>{let p=0;for(let i=0;i<hz*2;i++)p=advanceProgress(p,1000/hz,m.duration,1,true).progress;return p});expect(phases[0]).toBeCloseTo(phases[1],8);expect(phases[1]).toBeCloseTo(phases[2],8)}});
 it('aplica 2× de inmediato sin reiniciar fase y finaliza sin repetir',()=>{const first=advanceProgress(.2,100,4,1,true).progress;expect(first).toBeCloseTo(.225);expect(advanceProgress(first,100,4,2,true).progress).toBeCloseTo(.275);expect(advanceProgress(.95,400,4,1,false)).toMatchObject({progress:1,finished:true});expect(advanceProgress(.95,400,4,1,true).progress).toBeCloseTo(.05)});
 it('mantiene ciclos entre 3 y 4 s y curvas específicas con continuidad C1',()=>{const values=new Set<string>();for(const m of sessionMotions){expect(m.duration).toBeGreaterThanOrEqual(3);expect(m.duration).toBeLessThanOrEqual(4);expect(motionPhase(0,m.id)).toBeCloseTo(0,9);expect(motionPhase(1,m.id)).toBeCloseTo(0,9);expect(motionPhase(peakProgress[m.id],m.id)).toBeCloseTo(1,8);expect(Math.abs(motionPhase(.0001,m.id)/.0001)).toBeLessThan(.02);expect(Math.abs(motionPhase(.9999,m.id)/.0001)).toBeLessThan(.02);values.add(JSON.stringify([.2,.4,.6,.8].map(t=>motionPhase(t,m.id))))}expect(values.size).toBe(4)});
 it('registra cadence, renderizados y coste de script sin convertirlos en uso de CPU',()=>{const p=new AnimationProbe();p.reset('test');p.sample(0,.2);p.react(1);p.sample(1000/60,.2);p.sample(2000/60,.2,true);const r=p.report();expect(r.fps).toBeCloseTo(60);expect(r.reactCommits).toBe(1);expect(r.meanScriptMs).toBeCloseTo(.2)});
 it('enlaza una vez el SVG y evita escrituras redundantes en una pose estática',()=>{
  let queries=0,writes=0;class Node {parentElement:Node|null=null;map=new Map<string,Node>();querySelector(key:string){queries++;return this.map.get(key)??null}setAttribute(){writes++;}}
  const root=new Node(),torso=new Node(),head=new Node();root.map.set('[data-part="torso"]',torso);root.map.set('[data-part="head"]',head);torso.map.set('path',new Node());
  for(const part of ['far-leg','near-leg','far-arm','near-arm']){const group=new Node();root.map.set(`[data-part="${part}"]`,group);for(const key of part.includes('leg')?['lower-leg','foot']:['forearm']){const path=new Node();path.parentElement=new Node();group.map.set(`[data-part="${key}"]`,path)}}
  const fake=root as unknown as HTMLElement;fake.querySelectorAll=(()=>[]) as unknown as HTMLElement['querySelectorAll'];
  const draw=bindExerciseAvatar(fake,'squat'),initial=queries;draw(sessionPose('squat',.2));const first=writes;draw(sessionPose('squat',.2));expect(writes).toBe(first);draw(sessionPose('squat',.6));expect(writes).toBeGreaterThan(first);expect(queries).toBe(initial);
 });
});
