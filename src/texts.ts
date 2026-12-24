// Every text a buyer reads, in one place. A second language is a second object of the same type; README.md has the steps.
export const LOCALE = 'vi';

export const texts = {
  siteName: 'ECM',
  title: 'ECM – Mua sắm từ nhiều shop',
  description: 'Sàn mua sắm trực tuyến: tìm hàng từ nhiều shop và đặt trong một đơn.',
  skipToContent: 'Đi tới nội dung chính',
  homeLink: 'ECM, về trang chủ',
  tryAgain: 'Thử lại',
  backHome: 'Về trang chủ',
  home: {
    heading: 'Nhiều shop, một\u00a0lần\u00a0đặt\u00a0hàng',
    lead: 'ECM là sàn mua sắm đang được xây dựng. Trang tìm kiếm và trang sản phẩm sẽ có mặt ở đây trước tiên.',
    open: 'Sàn đang hoạt động',
    closed: 'Sàn tạm thời chưa sẵn sàng',
    closedAdvice: 'Bạn vui lòng thử lại sau ít phút.',
    checkedAt: 'Kiểm tra lúc',
    plansHeading: 'Sắp có trên ECM',
    plans: [
      { title: 'Tìm không cần gõ dấu', text: 'Gõ “ao thun” vẫn ra áo thun. Lọc theo ngành hàng và khoảng giá.' },
      {
        title: 'Một đơn cho nhiều shop',
        text: 'Chọn hàng của nhiều shop rồi đặt một lần. Mỗi shop giao phần của mình.',
      },
      { title: 'Trả tiền khi nhận hàng', text: 'Áp dụng ở những nơi hãng vận chuyển hỗ trợ thu tiền hộ.' },
    ],
  },
  notFound: {
    heading: 'Không tìm thấy trang',
    text: 'Địa chỉ này không có trên ECM, hoặc trang đã được gỡ.',
  },
  error: {
    heading: 'Trang này đang gặp lỗi',
    text: 'Lỗi đã được ghi lại. Bạn hãy thử lại, hoặc quay về trang chủ.',
  },
  footer: 'Bản dành cho phát triển và thử nghiệm, chưa bán hàng.',
};
