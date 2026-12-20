const CIVIL_DATETIME_PATTERN = /^\s*(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):(\d{2}))?\s*$/;
const API_TIMEZONE_PATTERN = /^([+-])(\d{2}):(\d{2})$/;

class CivilTimeValidationError extends Error {
    constructor(message, { code, field }) {
        super(message);
        this.name = 'CivilTimeValidationError';
        this.statusCode = 400;
        this.code = code;
        this.field = field;
    }
}

function hasValue(value) {
    return value !== undefined && value !== null && value !== '';
}

function validationError(message, code, field) {
    return new CivilTimeValidationError(message, { code, field });
}

function parseApiTimezone(timezone) {
    if (timezone === 'Z') return 0;
    const match = typeof timezone === 'string' ? timezone.match(API_TIMEZONE_PATTERN) : null;
    if (!match) {
        throw validationError('timezone 格式無效，應為 ±HH:MM 格式 (如 +08:00)', 'INVALID_TIMEZONE', 'timezone');
    }

    const hours = Number(match[2]);
    const minutes = Number(match[3]);
    if (minutes > 59 || hours > 14 || (hours === 14 && minutes !== 0)) {
        throw validationError('timezone 超出支援範圍', 'INVALID_TIMEZONE', 'timezone');
    }

    const totalMinutes = hours * 60 + minutes;
    return match[1] === '+' ? totalMinutes : -totalMinutes;
}

function parseBrowserOffset(timezoneOffset) {
    const numericOffset = typeof timezoneOffset === 'number'
        ? timezoneOffset
        : (typeof timezoneOffset === 'string' && /^-?\d+$/.test(timezoneOffset)
            ? Number(timezoneOffset)
            : Number.NaN);

    if (!Number.isInteger(numericOffset) || numericOffset < -840 || numericOffset > 840) {
        throw validationError('timezoneOffset 必須是 -840 到 840 之間的整數分鐘', 'INVALID_TIMEZONE_OFFSET', 'timezoneOffset');
    }

    return numericOffset;
}

function assertValidCalendarParts(parts, field) {
    const [year, month, day, hour, minute, second, millisecond] = parts;
    const utcDate = new Date(Date.UTC(year, month - 1, day, hour, minute, second, millisecond));
    const actual = [
        utcDate.getUTCFullYear(),
        utcDate.getUTCMonth() + 1,
        utcDate.getUTCDate(),
        utcDate.getUTCHours(),
        utcDate.getUTCMinutes(),
        utcDate.getUTCSeconds(),
        utcDate.getUTCMilliseconds()
    ];

    if (Number.isNaN(utcDate.getTime()) || actual.some((value, index) => value !== parts[index])) {
        throw validationError(`${field} 格式無效`, 'INVALID_DATETIME', field);
    }

    return utcDate;
}

function formatOffsetMinutes(totalMinutes) {
    const sign = totalMinutes >= 0 ? '+' : '-';
    const abs = Math.abs(totalMinutes);
    const hours = String(Math.floor(abs / 60)).padStart(2, '0');
    const minutes = String(abs % 60).padStart(2, '0');
    return `${sign}${hours}:${minutes}`;
}

function resolveEffectiveTimezone(input = {}, defaultTz = '+08:00') {
    if (hasValue(input.timezone)) {
        parseApiTimezone(input.timezone);
    }
    if (hasValue(input.timezoneOffset)) {
        parseBrowserOffset(input.timezoneOffset);
    }

    const rawWall = hasValue(input.userDateTime)
        ? String(input.userDateTime).trim()
        : (hasValue(input.datetime)
            ? String(input.datetime).trim()
            : (hasValue(input.date) && hasValue(input.time) ? `${String(input.date).trim()}T${String(input.time).trim()}` : null));
    const suffixMatch = rawWall ? rawWall.match(/(Z|[+-]\d{2}:\d{2})$/) : null;
    const suffix = suffixMatch ? suffixMatch[1] : null;

    // 帶明確非 Z 偏移的 ISO 牆上時間保留原本的偏移標示
    if (suffix && suffix !== 'Z') {
        return formatOffsetMinutes(parseApiTimezone(suffix));
    }
    // UTC 'Z' 或無明確偏移時，依 timezoneOffset / timezone 決定實際套用的時區
    if (hasValue(input.timezoneOffset)) {
        return formatOffsetMinutes(-parseBrowserOffset(input.timezoneOffset));
    }
    if (hasValue(input.timezone)) {
        return formatOffsetMinutes(parseApiTimezone(input.timezone));
    }
    if (suffix === 'Z') {
        return '+00:00';
    }
    return defaultTz;
}

function formatCivilIso(date, timezone = '+08:00') {
    const pad = (n) => String(n).padStart(2, '0');
    const base = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    return timezone ? `${base}${timezone}` : base;
}

function buildLocalDate(parts, field) {
    assertValidCalendarParts(parts, field);
    const [year, month, day, hour, minute, second, millisecond] = parts;
    const date = new Date(year, month - 1, day, hour, minute, second, millisecond);

    if (Number.isNaN(date.getTime())) {
        throw validationError(`${field} 格式無效`, 'INVALID_DATETIME', field);
    }

    // 若主機時區恰處於夏令時間（DST）跳時缺口（例如 America/New_York 3/8 02:30 被推成 03:30），
    // 鎖定民用欄位 getter，確保排盤引擎在任何主機時區皆讀到精準牆上時間
    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day ||
        date.getHours() !== hour ||
        date.getMinutes() !== minute ||
        date.getSeconds() !== second ||
        date.getMilliseconds() !== millisecond
    ) {
        Object.defineProperties(date, {
            getFullYear: { value: () => year },
            getMonth: { value: () => month - 1 },
            getDate: { value: () => day },
            getHours: { value: () => hour },
            getMinutes: { value: () => minute },
            getSeconds: { value: () => second },
            getMilliseconds: { value: () => millisecond }
        });
    }

    return date;
}

function parseCivilDateTime(value, field, timezone, timezoneOffset) {
    if (hasValue(timezone)) {
        parseApiTimezone(timezone);
    }
    if (hasValue(timezoneOffset)) {
        parseBrowserOffset(timezoneOffset);
    }

    const match = typeof value === 'string' ? value.match(CIVIL_DATETIME_PATTERN) : null;
    if (!match) {
        throw validationError(`${field} 格式無效`, 'INVALID_DATETIME', field);
    }

    if (match[8] && match[8] !== 'Z') {
        parseApiTimezone(match[8]);
    }

    const parts = [
        Number(match[1]),
        Number(match[2]),
        Number(match[3]),
        Number(match[4]),
        Number(match[5]),
        Number(match[6] || 0),
        Number((match[7] || '').padEnd(3, '0') || 0)
    ];

    // 使用 UTC 驗證日曆有效性，不受伺服器主機 DST 夏令時間缺口干擾
    const utcInstant = assertValidCalendarParts(parts, field);

    // 若傳入 UTC 'Z' 且同時指定目標時區，轉換為目標時區的牆上民用時間
    if (match[8] === 'Z' && (hasValue(timezone) || hasValue(timezoneOffset))) {
        return civilTimeFromInstant(utcInstant, timezoneOffset, timezone);
    }

    return buildLocalDate(parts, field);
}

function parseEpoch(timestamp) {
    const numericTimestamp = typeof timestamp === 'number'
        ? timestamp
        : (typeof timestamp === 'string' && /^-?\d+$/.test(timestamp)
            ? Number(timestamp)
            : Number.NaN);

    if (!Number.isSafeInteger(numericTimestamp) || Number.isNaN(new Date(numericTimestamp).getTime())) {
        throw validationError('timestamp 必須是有效的毫秒整數', 'INVALID_TIMESTAMP', 'timestamp');
    }

    return numericTimestamp;
}

function buildLocalDateFromUtcFields(date) {
    return buildLocalDate([
        date.getUTCFullYear(),
        date.getUTCMonth() + 1,
        date.getUTCDate(),
        date.getUTCHours(),
        date.getUTCMinutes(),
        date.getUTCSeconds(),
        date.getUTCMilliseconds()
    ], 'timestamp');
}

function civilTimeFromInstant(instant, timezoneOffset, timezone) {
    if (!(instant instanceof Date) || Number.isNaN(instant.getTime())) {
        throw validationError('timestamp 必須是有效的毫秒整數', 'INVALID_TIMESTAMP', 'timestamp');
    }

    let shiftMinutes = null;
    if (hasValue(timezone)) {
        parseApiTimezone(timezone);
    }
    if (hasValue(timezoneOffset)) {
        shiftMinutes = -parseBrowserOffset(timezoneOffset);
    } else if (hasValue(timezone)) {
        shiftMinutes = parseApiTimezone(timezone);
    }

    if (shiftMinutes === null) {
        return new Date(instant.getTime());
    }

    return buildLocalDateFromUtcFields(new Date(instant.getTime() + shiftMinutes * 60000));
}

function parseCivilTime(input = {}, { now = new Date() } = {}) {
    if (hasValue(input.userDateTime)) {
        return parseCivilDateTime(input.userDateTime, 'userDateTime', input.timezone, input.timezoneOffset);
    }
    if (hasValue(input.datetime)) {
        return parseCivilDateTime(input.datetime, 'datetime', input.timezone, input.timezoneOffset);
    }
    if (hasValue(input.date) && hasValue(input.time)) {
        return parseCivilDateTime(`${input.date}T${input.time}`, 'datetime', input.timezone, input.timezoneOffset);
    }
    if (hasValue(input.date)) {
        // 即使缺少 time 走既定 fallback，仍須嚴格驗證明確傳入的 date（拒絕 2026-02-30 等非法日期）
        normalizeDateBoundary(input.date, { boundary: 'start', timezone: input.timezone, timezoneOffset: input.timezoneOffset });
    }
    if (hasValue(input.timestamp)) {
        const timestamp = parseEpoch(input.timestamp);
        return civilTimeFromInstant(new Date(timestamp), input.timezoneOffset, input.timezone);
    }
    return civilTimeFromInstant(now, input.timezoneOffset, input.timezone);
}

function normalizeDateBoundary(dateInput, options = {}) {
    const boundary = options.boundary || 'start';
    const precision = options.precision || 'millisecond';
    const timezone = options.timezone;
    const timezoneOffset = options.timezoneOffset;

    if (!hasValue(dateInput)) {
        throw validationError('請提供有效的日期', 'MISSING_DATE', 'date');
    }
    if (hasValue(timezone)) {
        parseApiTimezone(timezone);
    }
    if (hasValue(timezoneOffset)) {
        parseBrowserOffset(timezoneOffset);
    }

    let year, month, day;

    if (typeof dateInput === 'number' || (typeof dateInput === 'string' && /^-?\d+$/.test(dateInput.trim()))) {
        const instant = civilTimeFromInstant(new Date(parseEpoch(dateInput)), timezoneOffset, timezone);
        year = instant.getFullYear();
        month = instant.getMonth() + 1;
        day = instant.getDate();
    } else if (typeof dateInput === 'string') {
        const trimmed = dateInput.trim();
        const dateMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (dateMatch) {
            year = Number(dateMatch[1]);
            month = Number(dateMatch[2]);
            day = Number(dateMatch[3]);
            // 檢查日曆有效性（例如 2026-02-30）
            buildLocalDate([year, month, day, 0, 0, 0, 0], 'date');
        } else {
            const parsedDate = parseCivilDateTime(trimmed, 'date', timezone, timezoneOffset);
            year = parsedDate.getFullYear();
            month = parsedDate.getMonth() + 1;
            day = parsedDate.getDate();
        }
    } else if (dateInput instanceof Date && !Number.isNaN(dateInput.getTime())) {
        year = dateInput.getFullYear();
        month = dateInput.getMonth() + 1;
        day = dateInput.getDate();
    } else {
        throw validationError('日期格式無效', 'INVALID_DATE', 'date');
    }

    if (boundary === 'start') {
        return buildLocalDate([year, month, day, 0, 0, 0, 0], 'date');
    } else if (boundary === 'end') {
        const ms = precision === 'second' ? 0 : 999;
        return buildLocalDate([year, month, day, 23, 59, 59, ms], 'date');
    } else if (boundary === 'next_day_start') {
        const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
        return buildLocalDate([nextDay.getUTCFullYear(), nextDay.getUTCMonth() + 1, nextDay.getUTCDate(), 0, 0, 0, 0], 'date');
    } else {
        throw validationError(`未知的邊界類型: ${boundary}，有效值為 start, end, next_day_start`, 'INVALID_BOUNDARY', 'boundary');
    }
}

function firstHasValue(...candidates) {
    for (const c of candidates) {
        if (hasValue(c)) return c;
    }
    return undefined;
}

function parseDateRange(input = {}, options = {}) {
    const rawStart = firstHasValue(input.startDate, input.start, input.from, input.dateFrom, input.date1, options.startDate, options.start);
    const rawEnd = firstHasValue(input.endDate, input.end, input.to, input.dateTo, input.date2, options.endDate, options.end);
    const timezone = firstHasValue(input.timezone, options.timezone);
    const timezoneOffset = firstHasValue(input.timezoneOffset, options.timezoneOffset);
    const precision = input.precision || options.precision || 'millisecond';

    if (!hasValue(rawStart)) {
        throw validationError('請提供開始日期 (startDate 或 from)', 'MISSING_START_DATE', 'startDate');
    }
    if (!hasValue(rawEnd)) {
        throw validationError('請提供結束日期 (endDate 或 to)', 'MISSING_END_DATE', 'endDate');
    }

    const startDateObj = normalizeDateBoundary(rawStart, { boundary: 'start', timezone, timezoneOffset, precision });
    const endInclusiveDateObj = normalizeDateBoundary(rawEnd, { boundary: 'end', timezone, timezoneOffset, precision });
    const endExclusiveDateObj = normalizeDateBoundary(rawEnd, { boundary: 'next_day_start', timezone, timezoneOffset });

    if (startDateObj.getTime() > endInclusiveDateObj.getTime()) {
        throw validationError('開始日期不能晚於結束日期', 'INVALID_DATE_RANGE', 'endDate');
    }

    const pad = (n, len = 2) => String(n).padStart(len, '0');
    const formatYmd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const formatIso = (d, ms = true) => `${formatYmd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${ms ? '.' + pad(d.getMilliseconds(), 3) : ''}`;

    const startDateStr = formatYmd(startDateObj);
    const endDateStr = formatYmd(endInclusiveDateObj);
    const startIso = formatIso(startDateObj, precision === 'millisecond');
    const endInclusiveIso = formatIso(endInclusiveDateObj, precision === 'millisecond');
    const endExclusiveIso = formatIso(endExclusiveDateObj, precision === 'millisecond');

    const startMidnightEpoch = Date.UTC(startDateObj.getFullYear(), startDateObj.getMonth(), startDateObj.getDate());
    const endMidnightEpoch = Date.UTC(endInclusiveDateObj.getFullYear(), endInclusiveDateObj.getMonth(), endInclusiveDateObj.getDate());
    const days = Math.round((endMidnightEpoch - startMidnightEpoch) / 86400000) + 1;

    let tzShiftMs = null;
    if (hasValue(timezoneOffset)) {
        tzShiftMs = -parseBrowserOffset(timezoneOffset) * 60000;
    } else if (hasValue(timezone)) {
        tzShiftMs = parseApiTimezone(timezone) * 60000;
    }
    const toBoundaryInstant = (d) => tzShiftMs !== null
        ? new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()) - tzShiftMs)
        : d;
    const startInstant = toBoundaryInstant(startDateObj);
    const endInclusiveInstant = toBoundaryInstant(endInclusiveDateObj);
    const endExclusiveInstant = toBoundaryInstant(endExclusiveDateObj);

    return {
        startDate: startDateStr,
        endDate: endDateStr,
        startDateTime: startIso,
        endDateTimeInclusive: endInclusiveIso,
        endDateTimeExclusive: endExclusiveIso,
        days,
        startEpoch: startInstant.getTime(),
        endInclusiveEpoch: endInclusiveInstant.getTime(),
        endExclusiveEpoch: endExclusiveInstant.getTime(),
        precision,
        timezone: timezone || null,
        sql: {
            betweenInclusive: `BETWEEN '${formatIso(startDateObj, false)}' AND '${formatIso(endInclusiveDateObj, false)}'`,
            halfOpen: `>= '${formatIso(startDateObj, false)}' AND < '${formatIso(endExclusiveDateObj, false)}'`
        },
        mongo: {
            inclusive: { $gte: startInstant, $lte: endInclusiveInstant },
            halfOpen: { $gte: startInstant, $lt: endExclusiveInstant }
        },
        contains(testDate) {
            let target;
            if (testDate instanceof Date) {
                target = testDate.getTime();
            } else if (typeof testDate === 'number') {
                target = testDate;
            } else if (typeof testDate === 'string') {
                try {
                    const trimmed = testDate.trim();
                    const explicitSuffix = trimmed.match(/(Z|[+-]\d{2}:\d{2})$/)?.[1];
                    if (explicitSuffix) {
                        const parsed = parseCivilTime({ datetime: trimmed });
                        const offsetMs = parseApiTimezone(explicitSuffix) * 60000;
                        target = Date.UTC(
                            parsed.getFullYear(), parsed.getMonth(), parsed.getDate(),
                            parsed.getHours(), parsed.getMinutes(), parsed.getSeconds(), parsed.getMilliseconds()
                        ) - offsetMs;
                    } else {
                        const parsed = parseCivilTime({ datetime: trimmed, timezone });
                        target = toBoundaryInstant(parsed).getTime();
                    }
                } catch {
                    return false;
                }
            } else {
                return false;
            }
            return target >= startInstant.getTime() && target <= endInclusiveInstant.getTime();
        },
        midnightBoundaryResolved: true,
        summary: `區間 ${startDateStr} 至 ${endDateStr}（共 ${days} 天），午夜邊界已校正：結束時刻為 ${endInclusiveIso}（或 < ${endExclusiveIso}）`
    };
}

module.exports = {
    CivilTimeValidationError,
    parseCivilTime,
    normalizeDateBoundary,
    parseDateRange,
    resolveEffectiveTimezone,
    formatCivilIso,
    formatOffsetMinutes
};

