import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import Month from './index';
import billReducer from '../../store/modules/billStore';

// Mock react-router-dom
jest.mock('react-router-dom');

// Mock antd-mobile 组件
jest.mock('antd-mobile', () => ({
  NavBar: ({ children, backIcon }) => <div data-testid="navbar">{children}</div>,
  DatePicker: ({ visible, onConfirm, onClose, precision, max }) => (
    visible ? (
      <div data-testid="date-picker">
        <button 
          data-testid="date-confirm" 
          onClick={() => onConfirm(new Date('2025-12-01'))}
        >
          确认
        </button>
        <button data-testid="date-close" onClick={onClose}>关闭</button>
      </div>
    ) : null
  )
}));

// Mock antd-mobile-icons
jest.mock('antd-mobile-icons', () => ({
  DownOutline: () => <span data-testid="icon-down">DownIcon</span>,
  UpOutline: () => <span data-testid="icon-up">UpIcon</span>
}));

// Mock DailyBill 组件
jest.mock('./comonents/DailyBill', () => {
  return function DailyBill({ day, dayBills }) {
    return (
      <div data-testid="daily-bill" data-day={day}>
        <div>日期: {day}</div>
        <div>账单数: {dayBills.length}</div>
      </div>
    );
  };
});

// Mock SCSS
jest.mock('./index.scss', () => ({}));

// Mock API
jest.mock('../../api/index', () => ({
  fetchBillList123: jest.fn()
}));

describe('Month 组件测试', () => {
  let store;
  const mockBillList = [
    {
      id: '1',
      date: '2025-11-01 10:00:00',
      type: 'pay',
      money: 100,
      useFor: '餐饮'
    },
    {
      id: '2',
      date: '2025-11-01 14:00:00',
      type: 'income',
      money: 500,
      useFor: '工资'
    },
    {
      id: '3',
      date: '2025-11-02 09:00:00',
      type: 'pay',
      money: 50,
      useFor: '交通'
    },
    {
      id: '4',
      date: '2025-12-01 10:00:00',
      type: 'pay',
      money: 200,
      useFor: '购物'
    }
  ];

  beforeEach(() => {
    // 创建测试用的 store
    store = configureStore({
      reducer: {
        bill: billReducer
      },
      preloadedState: {
        bill: {
          billList: mockBillList
        }
      }
    });
  });

  const renderWithProvider = (component) => {
    return render(
      <Provider store={store}>
        {component}
      </Provider>
    );
  };

  describe('组件渲染', () => {
    test('应该正确渲染 Month 组件', () => {
      renderWithProvider(<Month />);

      expect(screen.getByTestId('navbar')).toBeInTheDocument();
      expect(screen.getByText('月度账单')).toBeInTheDocument();
    });

    test('应该显示当前年份和月份', () => {
      renderWithProvider(<Month />);

      expect(screen.getByText('2025')).toBeInTheDocument();
      expect(screen.getByText('11 月账单')).toBeInTheDocument();
    });

    test('应该显示统计数据标签', () => {
      renderWithProvider(<Month />);

      expect(screen.getByText('支出')).toBeInTheDocument();
      expect(screen.getByText('收入')).toBeInTheDocument();
      expect(screen.getByText('结余')).toBeInTheDocument();
    });
  });

  describe('数据统计功能', () => {
    test('应该正确计算当月支出', () => {
      renderWithProvider(<Month />);

      // 2025-11 月的支出: 100 + 50 = 150
      const payElements = screen.getAllByText(/支出/);
      const payAmount = payElements[0].parentElement.querySelector('.amout');
      expect(payAmount).toHaveTextContent('150');
    });

    test('应该正确计算当月收入', () => {
      renderWithProvider(<Month />);

      // 2025-11 月的收入: 500
      const incomeElements = screen.getAllByText(/收入/);
      const incomeAmount = incomeElements[0].parentElement.querySelector('.amout');
      expect(incomeAmount).toHaveTextContent('500');
    });

    test('应该正确计算当月结余', () => {
      renderWithProvider(<Month />);

      // 2025-11 月的结余: 500 - 150 = 350
      const totalElements = screen.getAllByText(/结余/);
      const totalAmount = totalElements[0].parentElement.querySelector('.amout');
      expect(totalAmount).toHaveTextContent('350');
    });
  });

  describe('日期选择功能', () => {
    test('点击日期区域应该显示日期选择器', () => {
      renderWithProvider(<Month />);

      // 初始状态不显示日期选择器
      expect(screen.queryByTestId('date-picker')).not.toBeInTheDocument();

      // 点击日期区域
      const dateArea = screen.getByText('11 月账单').closest('.date');
      fireEvent.click(dateArea);

      // 应该显示日期选择器
      expect(screen.getByTestId('date-picker')).toBeInTheDocument();
    });

    test('点击日期选择器的关闭按钮应该隐藏选择器', () => {
      renderWithProvider(<Month />);

      // 打开日期选择器
      const dateArea = screen.getByText('11 月账单').closest('.date');
      fireEvent.click(dateArea);
      expect(screen.getByTestId('date-picker')).toBeInTheDocument();

      // 点击关闭按钮
      const closeButton = screen.getByTestId('date-close');
      fireEvent.click(closeButton);

      // 日期选择器应该隐藏
      expect(screen.queryByTestId('date-picker')).not.toBeInTheDocument();
    });

    test('确认选择日期后应该更新显示的月份', async () => {
      renderWithProvider(<Month />);

      // 打开日期选择器
      const dateArea = screen.getByText('11 月账单').closest('.date');
      fireEvent.click(dateArea);

      // 确认选择日期（mock 返回 2025-12-01）
      const confirmButton = screen.getByTestId('date-confirm');
      fireEvent.click(confirmButton);

      // 等待状态更新
      await waitFor(() => {
        expect(screen.getByText('12 月账单')).toBeInTheDocument();
      });

      // 日期选择器应该隐藏
      expect(screen.queryByTestId('date-picker')).not.toBeInTheDocument();
    });

    test('切换月份后应该更新统计数据', async () => {
      renderWithProvider(<Month />);

      // 初始是 11 月，支出 150
      let payAmount = screen.getAllByText(/支出/)[0].parentElement.querySelector('.amout');
      expect(payAmount).toHaveTextContent('150');

      // 切换到 12 月
      const dateArea = screen.getByText('11 月账单').closest('.date');
      fireEvent.click(dateArea);
      const confirmButton = screen.getByTestId('date-confirm');
      fireEvent.click(confirmButton);

      // 等待更新，12 月的支出: 200
      await waitFor(() => {
        payAmount = screen.getAllByText(/支出/)[0].parentElement.querySelector('.amout');
        expect(payAmount).toHaveTextContent('200');
      });
    });
  });

  describe('日期图标切换', () => {
    test('日期选择器关闭时应该显示上箭头图标', () => {
      renderWithProvider(<Month />);

      expect(screen.getByTestId('icon-up')).toBeInTheDocument();
      expect(screen.queryByTestId('icon-down')).not.toBeInTheDocument();
    });

    test('日期选择器打开时应该显示下箭头图标', () => {
      renderWithProvider(<Month />);

      // 打开日期选择器
      const dateArea = screen.getByText('11 月账单').closest('.date');
      fireEvent.click(dateArea);

      expect(screen.getByTestId('icon-down')).toBeInTheDocument();
      expect(screen.queryByTestId('icon-up')).not.toBeInTheDocument();
    });
  });

  describe('每日账单列表', () => {
    test('应该渲染每日账单组件', () => {
      renderWithProvider(<Month />);

      const dailyBills = screen.getAllByTestId('daily-bill');
      // 2025-11 月有 2 天的数据
      expect(dailyBills.length).toBeGreaterThan(0);
    });

    test('每日账单应该按日期分组', () => {
      renderWithProvider(<Month />);

      const dailyBills = screen.getAllByTestId('daily-bill');
      
      // 检查是否有 2025-11-1 和 2025-11-2 的数据
      const days = dailyBills.map(bill => bill.getAttribute('data-day'));
      expect(days).toContain('2025-11-1');
      expect(days).toContain('2025-11-2');
    });
  });

  describe('数据分组功能', () => {
    test('空账单列表应该正常处理', () => {
      const emptyStore = configureStore({
        reducer: {
          bill: billReducer
        },
        preloadedState: {
          bill: {
            billList: []
          }
        }
      });

      render(
        <Provider store={emptyStore}>
          <Month />
        </Provider>
      );

      // 应该显示 0 的统计数据
      const payAmount = screen.getAllByText(/支出/)[0].parentElement.querySelector('.amout');
      expect(payAmount).toHaveTextContent('0');
    });

    test('应该正确处理小数金额', () => {
      const decimalStore = configureStore({
        reducer: {
          bill: billReducer
        },
        preloadedState: {
          bill: {
            billList: [
              {
                id: '1',
                date: '2025-11-01 10:00:00',
                type: 'pay',
                money: 10.5,
                useFor: '餐饮'
              },
              {
                id: '2',
                date: '2025-11-01 14:00:00',
                type: 'pay',
                money: 20.3,
                useFor: '交通'
              }
            ]
          }
        }
      });

      render(
        <Provider store={decimalStore}>
          <Month />
        </Provider>
      );

      // 10.5 + 20.3 = 30.8
      const payAmount = screen.getAllByText(/支出/)[0].parentElement.querySelector('.amout');
      expect(payAmount).toHaveTextContent('30.8');
    });
  });

  describe('组件结构', () => {
    test('应该有正确的 CSS 类名', () => {
      const { container } = renderWithProvider(<Month />);

      expect(container.querySelector('.month-bill')).toBeInTheDocument();
      expect(container.querySelector('.title')).toBeInTheDocument();
      expect(container.querySelector('.top')).toBeInTheDocument();
      expect(container.querySelector('.date')).toBeInTheDocument();
      expect(container.querySelector('.detail')).toBeInTheDocument();
      expect(container.querySelector('.daily-bill')).toBeInTheDocument();
    });

    test('统计区域应该包含三个统计项', () => {
      const { container } = renderWithProvider(<Month />);

      const items = container.querySelectorAll('.detail .item');
      expect(items).toHaveLength(3);
    });
  });
});
