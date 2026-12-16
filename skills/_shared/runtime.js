#!/usr/bin/env node

/**
 * Shared thin runtime for 888qi-fortune online API-first skill scripts.
 * All divination calculations execute on https://qi.david888.com (Single Source of Truth)
 * so bug fixes and algorithm upgrades take effect immediately without stale local engines.
 */
const { readCliInput, readJsonOrStdin } = require('./cli-input');

module.exports = {
    readCliInput,
    readJsonOrStdin
};
