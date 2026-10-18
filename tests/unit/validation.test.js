import assert from 'node:assert/strict';
import test from 'node:test';
import { mailtoLink, validate } from '../../js/validation.js';

test('required fields must not be blank', () => {
  for (const field of ['name', 'email', 'message']) assert.notEqual(validate(field, '   '), '');
});

test('e-mail addresses', () => {
  for (const ok of ['a@b.ch', 'vor.nach+x@mail.firma.ch', ' a@b.ch ']) assert.equal(validate('email', ok), '');
  for (const bad of ['a', 'a@b', 'a b@c.ch', '@b.ch']) assert.notEqual(validate('email', bad), '');
});

test('mailto link escapes line breaks, umlauts and &', () => {
  const link = mailtoLink('x@y.ch', { name: 'Müller & Söhne', email: 'm@y.ch', message: 'Guten Tag\nbcc=spam@test.ch' });
  assert.ok(link.startsWith('mailto:x@y.ch?subject=Nachricht%20von%20M%C3%BCller%20%26%20S%C3%B6hne&body=Guten%20Tag%0A'));
  assert.equal(link.split('&').length, 2);
});
