import test from 'node:test';
import assert from 'node:assert/strict';
import {trafficEvent} from '../traffic.mjs';
test('tráfico clasifica origen WordPress sin registrar secretos ni identificadores',()=>{
 const r={method:'GET',headers:{'user-agent':'WordPress/6.9 private-value',referer:'https://wp.example.org/a?token=private-value',cookie:'secret',authorization:'Bearer secret'}};
 const e=trafficEvent(r,'/healthz',{});assert.deepEqual(e,{endpoint:'/healthz',method:'GET',source:'wp.example.org',agent:'wordpress'});
 assert.equal(JSON.stringify(e).includes('private-value'),false);assert.equal(trafficEvent(r,'/media/0001.jpg',{}),null);assert.equal(trafficEvent(r,'/healthz',{UIC_TRAFFIC_LOG:'false'}),null);
});
