import { isTestAccount, isTestComplaint, isTestNotification } from '../../../utils/genuineData';

describe('BUG-ANDROID-01: Genuine Emergency & Notification Filtering', () => {
  test('Does NOT suppress genuine Medical, Police, Fire, or Gas Leak emergencies by title or ID', () => {
    const genuineCitizen = {
      id: 2,
      user_id: 2,
      email: 'sivasaikoduru@gmail.com',
      full_name: 'Siva Sai Koduru',
    };

    const emergencyTitles = [
      'Emergency: Medical',
      'Emergency: Police',
      'Emergency: Fire',
      'Gas Leak Emergency',
      'Emergency for Notifications',
    ];

    emergencyTitles.forEach((title, idx) => {
      const complaint = {
        id: 540 + idx,
        complaint_number: `EC-2026-000${540 + idx}`,
        title,
        category: title.replace('Emergency: ', ''),
        is_emergency: true,
        is_critical: true,
        is_test: false,
        citizen: genuineCitizen,
        user_id: 2,
      };
      expect(isTestComplaint(complaint)).toBe(false);
    });
  });

  test('Does NOT hide new genuine notifications with complaint_id >= 427', () => {
    const genuineNotif = {
      id: '7001',
      complaint_id: '545',
      title: '🚨 CRITICAL INCIDENT',
      message: 'A critical complaint requires immediate attention. Complaint EC-2026-000545',
      is_test: false,
      is_read: false,
    };
    expect(isTestNotification(genuineNotif)).toBe(false);
  });

  test('Isolates synthetic test accounts, complaints, and notifications via explicit metadata and test identity', () => {
    const regtestUser = {
      id: 67,
      user_id: 67,
      email: 'regtest_emergency_user@example.com',
      name: 'Test User',
    };
    expect(isTestAccount(regtestUser)).toBe(true);
    expect(
      isTestComplaint({
        id: 550,
        title: 'Emergency: Fire',
        is_test: true,
        citizen: regtestUser,
      })
    ).toBe(true);
    expect(
      isTestComplaint({
        id: 551,
        title: 'Any Custom Title',
        is_synthetic: true,
      })
    ).toBe(true);
    expect(
      isTestNotification({
        id: '7002',
        complaint_id: '550',
        title: 'Emergency Report Created',
        message: 'Your emergency report has been received.',
        is_test: true,
      })
    ).toBe(true);
  });
});
