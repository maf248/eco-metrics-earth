import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { WATER_FOOTPRINT_META } from '../../src/modules/water-footprint/water-footprint.attribution';
import { WaterFootprintController } from '../../src/modules/water-footprint/water-footprint.controller';
import { WaterFootprintService } from '../../src/modules/water-footprint/water-footprint.service';

describe('WaterFootprintController', () => {
  let controller: WaterFootprintController;
  const service = {
    getAllProducts: jest.fn(),
    getByCategory: jest.fn(),
  };

  const mockProducts = [
    {
      product: 'Apples',
      category: 'Food & Beverages',
      waterFootprintLiters: 180.1,
      unit: 'per kg',
      waterType: 'blue',
      source: 'Poore & Nemecek (2018), Science',
      sourceUrl: 'https://ourworldindata.org/grapher/water-withdrawals-per-kg-poore',
      methodology:
        'Freshwater withdrawals per kg of final product. Based on ~38,700 farms in 119 countries.',
    },
    {
      product: 'Cotton (seed cotton)',
      category: 'Textiles',
      waterFootprintLiters: 4030,
      unit: 'per kg',
      waterType: 'green-blue-grey',
      source: 'Mekonnen & Hoekstra (2011), Hydrology and Earth System Sciences',
      sourceUrl: 'https://doi.org/10.5194/hess-15-1577-2011',
      methodology: 'Global average for seed cotton.',
    },
    {
      product: 'Portland cement (CEM I)',
      category: 'Manufactured',
      waterFootprintLiters: 2.6,
      unit: 'per kg',
      waterType: 'blue',
      source: 'Gerbens-Leenes, Hoekstra & Bosman (2018), Water Resources and Industry',
      sourceUrl: 'https://doi.org/10.1016/j.wri.2017.11.002',
      methodology: 'Blue water footprint of ordinary Portland cement.',
    },
    {
      product: 'AI text prompt (Gemini, median)',
      category: 'Digital & Computing',
      waterFootprintLiters: 0.00026,
      unit: 'per prompt',
      waterType: 'lifecycle-onsite',
      source: 'Google (2025), Measuring the environmental impact of delivering AI at Google Scale',
      sourceUrl: 'https://arxiv.org/abs/2508.15734',
      methodology: 'On-site data-centre water consumption per median text prompt.',
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WaterFootprintController],
      providers: [
        {
          provide: WaterFootprintService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<WaterFootprintController>(WaterFootprintController);
    jest.clearAllMocks();
  });

  it('should return all products when no category is provided', () => {
    service.getAllProducts.mockReturnValue(mockProducts);

    expect(controller.getProducts()).toEqual({
      success: true,
      data: mockProducts,
      status: 200,
      meta: WATER_FOOTPRINT_META,
    });
    expect(service.getAllProducts).toHaveBeenCalledTimes(1);
  });

  it('should name the site as the compiler, with the license of each source left to it', () => {
    service.getAllProducts.mockReturnValue(mockProducts);

    expect(controller.getProducts().meta?.source).toMatchObject({
      provider: 'eco-metrics earth',
      license: 'Varies by source',
      sourceUrl: 'https://eco-metrics.earth/',
    });
  });

  it('should return filtered products for a valid category', () => {
    service.getByCategory.mockReturnValue([mockProducts[0]]);

    expect(controller.getProducts('food-beverages')).toEqual({
      success: true,
      data: [mockProducts[0]],
      status: 200,
      meta: WATER_FOOTPRINT_META,
    });
    expect(service.getByCategory).toHaveBeenCalledWith('food-beverages');
  });

  it('should throw BadRequestException for an invalid category slug', () => {
    service.getByCategory.mockImplementation(() => {
      throw new BadRequestException(
        'Invalid category filter. Valid values: food-beverages, textiles, technology, manufactured, digital-computing, vehicles, energy-extractives',
      );
    });

    expect(() => controller.getProducts('invalid')).toThrow(BadRequestException);
  });

  it('should return a 200 response with an empty array when the filter yields no results', () => {
    service.getByCategory.mockReturnValue([]);

    expect(controller.getProducts('manufactured')).toEqual({
      success: true,
      data: [],
      status: 200,
      meta: WATER_FOOTPRINT_META,
    });
  });

  it('should propagate unexpected errors thrown by the service', () => {
    const internalError = new Error('Unexpected service failure');
    service.getByCategory.mockImplementation(() => {
      throw internalError;
    });

    expect(() => controller.getProducts('food-beverages')).toThrow(internalError);
  });
});
