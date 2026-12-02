import test from 'node:test';
import assert from 'node:assert/strict';
import {config, predictions, choosePrediction, campaignUrl, isOfferActive} from './config.mjs';
test('all 30 predictions and valid templates cycle by category',()=>{
  const seen=new Set();
  for(let i=0;i<25;i++)assert.deepEqual(choosePrediction(seen,()=>.5,0),{index:[12,13,11,14,10,15,9,16,8,17,7,18,6,19,5,20,4,21,3,22,2,23,1,24,0][i],template:1});
  for(let i=0;i<5;i++)assert.equal(choosePrediction(seen,()=>.02).template,3);
  assert.equal(seen.size,30);
  assert.equal(new Set(predictions).size,30);
  choosePrediction(seen,()=>.5,0);
  assert.equal(seen.size,6);
});
test('gold threshold and fixed promo',()=>{
  assert.equal(choosePrediction(new Set(),()=>.04999).template,3);
  assert.notEqual(choosePrediction(new Set(),()=>.05).template,3);
  assert.equal(config.discount,10);
  assert.equal(config.promo,'ЗДРАВО2027');
});
test('offer expires at local midnight and campaign links retain subfolder',()=>{
  const expiry=Date.parse(config.expiresAt);
  assert.equal(isOfferActive(expiry-1),true);
  assert.equal(isOfferActive(expiry),false);
  assert.equal(campaignUrl('https://example.com/newyear/?old=1','store','qr'),'https://example.com/newyear/?utm_source=store&utm_medium=qr&utm_campaign=newyear2027');
});
