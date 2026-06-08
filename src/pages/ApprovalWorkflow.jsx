import React, { useState } from 'react';
import { Table, Button, Tag, Space, message, Card, Tabs, Modal, Descriptions, Input, Badge, Empty } from 'antd';
import dayjs from 'dayjs';
import useStore from '../store/useStore';

const { TextArea } = Input;

const typeMap = {
  plan_adjustment: { label: '计划调整', color: 'blue' },
  shift_swap: { label: '换班申请', color: 'cyan' },
  procurement: { label: '采购审批', color: 'orange' },
  maintenance: { label: '维保审批', color: 'purple' },
};

const statusMap = {
  pending: { label: '待审批', color: 'orange' },
  approved: { label: '已批准', color: 'green' },
  rejected: { label: '已驳回', color: 'red' },
};

const ApprovalWorkflow = () => {
  const { approvals, updateApproval } = useStore();
  const [activeTab, setActiveTab] = useState('pending');
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentRecord, setCurrentRecord] = useState(null);
  const [approveVisible, setApproveVisible] = useState(false);
  const [rejectVisible, setRejectVisible] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const currentUser = '生产经理';

  const pendingList = approvals.filter((a) => a.status === 'pending');
  const handledList = approvals.filter((a) => a.status === 'approved' || a.status === 'rejected');
  const myRequestList = approvals.filter((a) => a.requester === currentUser);

  const handleViewDetail = (record) => {
    setCurrentRecord(record);
    setDetailVisible(true);
  };

  const handleApprove = (record) => {
    setCurrentRecord(record);
    setApproveVisible(true);
  };

  const confirmApprove = () => {
    updateApproval({
      ...currentRecord,
      status: 'approved',
      approver: currentUser,
      approveTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    });
    message.success('审批通过');
    setApproveVisible(false);
    setCurrentRecord(null);
  };

  const handleReject = (record) => {
    setCurrentRecord(record);
    setRejectReason('');
    setRejectVisible(true);
  };

  const confirmReject = () => {
    if (!rejectReason.trim()) {
      message.warning('请填写驳回原因');
      return;
    }
    updateApproval({
      ...currentRecord,
      status: 'rejected',
      approver: currentUser,
      approveTime: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      reason: rejectReason,
    });
    message.success('已驳回');
    setRejectVisible(false);
    setCurrentRecord(null);
    setRejectReason('');
  };

  const columns = [
    {
      title: '审批类型',
      dataIndex: 'type',
      key: 'type',
      render: (type) => (
        <Tag color={typeMap[type]?.color}>{typeMap[type]?.label || type}</Tag>
      ),
    },
    { title: '关联单号', dataIndex: 'referenceId', key: 'referenceId' },
    { title: '申请人', dataIndex: 'requester', key: 'requester' },
    {
      title: '申请时间',
      dataIndex: 'requestTime',
      key: 'requestTime',
      render: (time) => time ? dayjs(time).format('YYYY-MM-DD HH:mm:ss') : '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={statusMap[status]?.color}>{statusMap[status]?.label || status}</Tag>
      ),
    },
    { title: '审批人', dataIndex: 'approver', key: 'approver', render: (v) => v || '-' },
    {
      title: '审批时间',
      dataIndex: 'approveTime',
      key: 'approveTime',
      render: (time) => time ? dayjs(time).format('YYYY-MM-DD HH:mm:ss') : '-',
    },
    {
      title: '申请原因',
      dataIndex: 'reason',
      key: 'reason',
      ellipsis: true,
      render: (v) => v || '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => {
        if (activeTab === 'pending') {
          return (
            <Space>
              <Button type="primary" size="small" onClick={() => handleApprove(record)}>
                批准
              </Button>
              <Button danger size="small" onClick={() => handleReject(record)}>
                驳回
              </Button>
            </Space>
          );
        }
        return (
          <Button type="link" size="small" onClick={() => handleViewDetail(record)}>
            查看详情
          </Button>
        );
      },
    },
  ];

  const renderTable = (dataSource, emptyText) => {
    if (dataSource.length === 0) {
      return <Empty description={emptyText} />;
    }
    return (
      <Table
        rowKey="id"
        columns={columns}
        dataSource={dataSource}
        pagination={{ pageSize: 10 }}
        scroll={{ x: 1100 }}
      />
    );
  };

  const tabItems = [
    {
      key: 'pending',
      label: (
        <span>
          待我审批 <Badge count={pendingList.length} offset={[6, -2]} />
        </span>
      ),
      children: renderTable(pendingList, '暂无待审批事项'),
    },
    {
      key: 'handled',
      label: '我已审批',
      children: renderTable(handledList, '暂无已审批记录'),
    },
    {
      key: 'mine',
      label: '我的申请',
      children: renderTable(myRequestList, '暂无申请记录'),
    },
  ];

  const detailModalContent = currentRecord && (
    <Descriptions bordered column={2} size="small">
      <Descriptions.Item label="审批类型">
        <Tag color={typeMap[currentRecord.type]?.color}>
          {typeMap[currentRecord.type]?.label || currentRecord.type}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="关联单号">{currentRecord.referenceId}</Descriptions.Item>
      <Descriptions.Item label="申请人">{currentRecord.requester}</Descriptions.Item>
      <Descriptions.Item label="申请时间">
        {currentRecord.requestTime
          ? dayjs(currentRecord.requestTime).format('YYYY-MM-DD HH:mm:ss')
          : '-'}
      </Descriptions.Item>
      <Descriptions.Item label="状态">
        <Tag color={statusMap[currentRecord.status]?.color}>
          {statusMap[currentRecord.status]?.label || currentRecord.status}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="审批人">{currentRecord.approver || '-'}</Descriptions.Item>
      <Descriptions.Item label="审批时间">
        {currentRecord.approveTime
          ? dayjs(currentRecord.approveTime).format('YYYY-MM-DD HH:mm:ss')
          : '-'}
      </Descriptions.Item>
      <Descriptions.Item label="申请原因" span={2}>
        {currentRecord.reason || '-'}
      </Descriptions.Item>
    </Descriptions>
  );

  return (
    <Card>
      <h2 style={{ marginBottom: 16 }}>审批中心</h2>
      <Tabs
        activeKey={activeTab}
        onChange={(key) => setActiveTab(key)}
        items={tabItems}
      />

      <Modal
        title="审批详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={<Button onClick={() => setDetailVisible(false)}>关闭</Button>}
        width={680}
      >
        {detailModalContent}
      </Modal>

      <Modal
        title="确认批准"
        open={approveVisible}
        onOk={confirmApprove}
        onCancel={() => setApproveVisible(false)}
        okText="确认"
        cancelText="取消"
      >
        <p>确认批准该申请？</p>
        {currentRecord && (
          <Descriptions bordered column={1} size="small" style={{ marginTop: 12 }}>
            <Descriptions.Item label="审批类型">
              {typeMap[currentRecord.type]?.label || currentRecord.type}
            </Descriptions.Item>
            <Descriptions.Item label="关联单号">{currentRecord.referenceId}</Descriptions.Item>
            <Descriptions.Item label="申请人">{currentRecord.requester}</Descriptions.Item>
            <Descriptions.Item label="申请原因">{currentRecord.reason || '-'}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      <Modal
        title="驳回申请"
        open={rejectVisible}
        onOk={confirmReject}
        onCancel={() => setRejectVisible(false)}
        okText="确认驳回"
        cancelText="取消"
      >
        <p style={{ marginBottom: 8 }}>请填写驳回原因：</p>
        <TextArea
          rows={4}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="请输入驳回原因（必填）"
        />
      </Modal>
    </Card>
  );
};

export default ApprovalWorkflow;
