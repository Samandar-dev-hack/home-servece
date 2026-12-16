import { matchDistrict, pickStreet } from '../src/geo/place-match';

describe('district matcher', () => {
  it('matches the district names Nominatim gives in Uzbek, Russian and English spellings', () => {
    const cases: Array<[string, string]> = [
      ['Yunusobod Tumani', 'yunusobod'],
      ['Юнусабадский район', 'yunusobod'],
      ['Yunusabad District', 'yunusobod'],
      ['Chilonzor Tumani', 'chilonzor'],
      ['Чиланзарский район', 'chilonzor'],
      ['Chilanzar', 'chilonzor'],
      ['Sergeli tumani', 'sergeli'],
      ["Sirg'ali", 'sergeli'],
      ['Sirgʻali tumani', 'sergeli'],
      ['Сергелийский район', 'sergeli'],
      ['Bektemir tumani', 'bektemir'],
      ['Бектемирский район', 'bektemir'],
      ['Mirobod tumani', 'mirobod'],
      ['Мирабадский район', 'mirobod'],
      ['Mirzo Ulugʻbek tumani', 'mirzo-ulugbek'],
      ["Mirzo-Ulug'bek", 'mirzo-ulugbek'],
      ['Мирзо-Улугбекский район', 'mirzo-ulugbek'],
      ['Olmazor tumani', 'olmazor'],
      ['Алмазарский район', 'olmazor'],
      ['Shayxontohur tumani', 'shayxontohur'],
      ['Шайхантахурский район', 'shayxontohur'],
      ['Uchtepa tumani', 'uchtepa'],
      ['Учтепинский район', 'uchtepa'],
      ['Yakkasaroy tumani', 'yakkasaroy'],
      ['Яккасарайский район', 'yakkasaroy'],
      ['Yangihayot tumani', 'yangihayot'],
      ['Янгиҳаёт тумани', 'yangihayot'],
      ['Yashnobod tumani', 'yashnobod'],
      ['Яшнабадский район', 'yashnobod'],
    ];
    for (const [name, slug] of cases) expect({ name, slug: matchDistrict({ district: name }) }).toEqual({ name, slug });
  });

  it('answers null for places outside our districts', () => {
    for (const name of ['Zangiota tumani', 'Qibray tumani', 'Toshkent', '', '   ', 'tumani', 'район']) {
      expect({ name, slug: matchDistrict({ district: name }) }).toEqual({ name, slug: null });
    }
    expect(matchDistrict({})).toBeNull();
    expect(matchDistrict({ city: 'Yunusobod', road: 'Chilonzor' })).toBeNull();
  });

  it('looks at district, city_district, suburb and county in that order', () => {
    expect(matchDistrict({ district: 'Yunusobod Tumani', suburb: 'Chilonzor' })).toBe('yunusobod');
    expect(matchDistrict({ district: 'Toshkent', suburb: 'Chilonzor' })).toBe('chilonzor');
    expect(matchDistrict({ city_district: 'Olmazor', suburb: 'Chilonzor' })).toBe('olmazor');
    expect(matchDistrict({ suburb: 'Sergeli', county: 'Yunusobod tumani' })).toBe('sergeli');
    expect(matchDistrict({ county: 'Bektemir tumani' })).toBe('bektemir');
  });
});

describe('street picker', () => {
  it('prefers road, then locality, quarter and neighbourhood', () => {
    expect(pickStreet({ road: ' Navoiy ', locality: 'L', quarter: 'Q', neighbourhood: 'N', house_number: '5' })).toBe('Navoiy');
    expect(pickStreet({ locality: 'Chilonzor 9 kvartal', quarter: 'Q', neighbourhood: 'N' })).toBe('Chilonzor 9 kvartal');
    expect(pickStreet({ quarter: 'Sergeli-8А', neighbourhood: 'N' })).toBe('Sergeli-8А');
    expect(pickStreet({ neighbourhood: 'Yunusobod-4' })).toBe('Yunusobod-4');
  });

  it('never answers the house number and skips blank parts', () => {
    expect(pickStreet({ house_number: '12', district: 'Yunusobod Tumani' })).toBeNull();
    expect(pickStreet({ road: '   ', locality: 'Qashqar' })).toBe('Qashqar');
    expect(pickStreet({ road: 'x'.repeat(130) })).toBe('x'.repeat(120));
  });
});

describe('Yandex district names in Russian', () => {
  it.each([
    ['Бектемирский район', 'bektemir'],
    ['Чиланзарский район', 'chilonzor'],
    ['Мирабадский район', 'mirobod'],
    ['Мирзо-Улугбекский район', 'mirzo-ulugbek'],
    ['Алмазарский район', 'olmazor'],
    ['Сергелийский район', 'sergeli'],
    ['Шайхантахурский район', 'shayxontohur'],
    ['Учтепинский район', 'uchtepa'],
    ['Яккасарайский район', 'yakkasaroy'],
    ['Янгихаётский район', 'yangihayot'],
    ['Яшнабадский район', 'yashnobod'],
    ['Юнусабадский район', 'yunusobod'],
  ])('%s → %s', (name, slug) => {
    expect(matchDistrict({ district: name })).toBe(slug);
  });
});
